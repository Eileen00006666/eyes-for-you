import axios from 'axios';
import { getFirestore } from '../config/firebase';
import { AppError } from '../utils/errorHandler';
import { GeoLocation } from '../types';

// ── Configuration ────────────────────────────────────────────────────

const GOOGLE_MAPS_API_KEY = process.env.GOOGLE_MAPS_API_KEY || '';
const DIRECTIONS_URL = 'https://maps.googleapis.com/maps/api/directions/json';
const ROUTE_TIMEOUT_MS = parseInt(process.env.ROUTE_TIMEOUT_MS || '10000', 10);

// ── Types ────────────────────────────────────────────────────────────

export interface RouteInput {
    volunteerLocation: GeoLocation;
    requestLocation: GeoLocation;
}

export interface RouteResult {
    distanceKm: number;
    estimatedMinutes: number;
    polyline: string;
    summary: string;
    steps: RouteStep[];
}

export interface RouteStep {
    instruction: string;
    distanceMeters: number;
    durationSeconds: number;
}

// ── Main: calculateRoute via Google Maps Directions API ──────────────

/**
 * Calculate a walking route from the volunteer's location to the
 * request location using the Google Maps Directions API.
 *
 * Returns distanceKm, estimatedMinutes, encoded polyline, and
 * step-by-step instructions.
 *
 * Falls back to straight-line estimate when the API key is missing
 * or the request fails.
 */
export async function calculateRoute(input: RouteInput): Promise<RouteResult> {
    const { volunteerLocation, requestLocation } = input;

    // ── Guard: API key must be set ───────────────────────────────────
    if (!GOOGLE_MAPS_API_KEY) {
        console.warn('GOOGLE_MAPS_API_KEY not set — returning straight-line estimate.');
        return buildFallbackRoute(volunteerLocation, requestLocation);
    }

    try {
        const origin = `${volunteerLocation.lat},${volunteerLocation.lng}`;
        const destination = `${requestLocation.lat},${requestLocation.lng}`;

        const response = await axios.get(DIRECTIONS_URL, {
            params: {
                origin,
                destination,
                mode: 'walking',
                key: GOOGLE_MAPS_API_KEY,
            },
            timeout: ROUTE_TIMEOUT_MS,
        });

        const data = response.data;

        // Google returns status at the top level
        if (data.status !== 'OK') {
            console.error('Google Directions API error:', data.status, data.error_message);

            if (data.status === 'ZERO_RESULTS') {
                throw new AppError(
                    'No walking route found between these locations',
                    404,
                    'NO_ROUTE_FOUND'
                );
            }
            if (data.status === 'REQUEST_DENIED') {
                console.error('Directions API key may be invalid or restricted.');
                return buildFallbackRoute(volunteerLocation, requestLocation);
            }

            return buildFallbackRoute(volunteerLocation, requestLocation);
        }

        const route = data.routes[0];
        const leg = route.legs[0];

        // Parse steps
        const steps: RouteStep[] = leg.steps.map((s: any) => ({
            instruction: s.html_instructions?.replace(/<[^>]*>/g, '') || '',
            distanceMeters: s.distance?.value || 0,
            durationSeconds: s.duration?.value || 0,
        }));

        return {
            distanceKm: parseFloat((leg.distance.value / 1000).toFixed(2)),
            estimatedMinutes: Math.ceil(leg.duration.value / 60),
            polyline: route.overview_polyline?.points || '',
            summary: route.summary || `${leg.distance.text}, ${leg.duration.text}`,
            steps,
        };
    } catch (error: unknown) {
        if (error instanceof AppError) throw error;

        // Timeout
        if (axios.isAxiosError(error) && (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT')) {
            console.error(`Google Directions API timed out after ${ROUTE_TIMEOUT_MS}ms`);
            return buildFallbackRoute(volunteerLocation, requestLocation);
        }

        console.error('Error calling Google Directions API:', error);
        return buildFallbackRoute(volunteerLocation, requestLocation);
    }
}

// ── Fallback: straight-line estimate ─────────────────────────────────

function buildFallbackRoute(origin: GeoLocation, destination: GeoLocation): RouteResult {
    const distanceMeters = haversineDistance(origin.lat, origin.lng, destination.lat, destination.lng);
    const distanceKm = parseFloat((distanceMeters / 1000).toFixed(2));
    // Average walking speed ≈ 5 km/h
    const estimatedMinutes = Math.ceil((distanceKm / 5) * 60);

    return {
        distanceKm,
        estimatedMinutes,
        polyline: '',  // no polyline available without the API
        summary: `Straight-line estimate: ${distanceKm} km, ~${estimatedMinutes} min walking`,
        steps: [
            {
                instruction: `Walk toward the destination (${distanceKm} km away)`,
                distanceMeters: Math.round(distanceMeters),
                durationSeconds: estimatedMinutes * 60,
            },
        ],
    };
}

// ── Haversine formula ────────────────────────────────────────────────

function haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const R = 6371e3; // Earth's radius in meters
    const φ1 = (lat1 * Math.PI) / 180;
    const φ2 = (lat2 * Math.PI) / 180;
    const Δφ = ((lat2 - lat1) * Math.PI) / 180;
    const Δλ = ((lng2 - lng1) * Math.PI) / 180;

    const a =
        Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
        Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c;
}
