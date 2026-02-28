/**
 * Type definitions for the application
 */

import { firestore } from 'firebase-admin';
import Timestamp = firestore.Timestamp;

// ── Enums ────────────────────────────────────────────────────────────

/**
 * User role — matches Firestore "users" collection
 */
export enum UserRole {
    CITIZEN = 'citizen',
    VOLUNTEER = 'volunteer',
    ADMIN = 'admin',
}

/**
 * Request status — matches Firestore "requests" collection
 */
export enum RequestStatus {
    OPEN = 'open',
    MATCHED = 'matched',
    CLOSED = 'closed',
}

/**
 * Risk level for environment analysis
 */
export enum RiskLevel {
    LOW = 'low',
    MEDIUM = 'medium',
    HIGH = 'high',
}

/**
 * User status
 */
export enum UserStatus {
    ACTIVE = 'active',
    INACTIVE = 'inactive',
    SUSPENDED = 'suspended',
    DELETED = 'deleted',
}

// ── Firestore Collection: users ──────────────────────────────────────

/**
 * User document stored in Firestore `users/{uid}`
 */
export interface User {
    uid: string;
    name: string;
    email: string;
    role: 'citizen' | 'volunteer' | 'admin';
    activeRequestId?: string | null;
    createdAt: Timestamp;
}

// ── Firestore Collection: requests ───────────────────────────────────

/**
 * Environment analysis attached to a request
 */
export interface EnvironmentAnalysis {
    riskLevel: 'low' | 'medium' | 'high';
    summary: string;
    recommendation: string;
}

/**
 * GeoLocation point
 */
export interface GeoLocation {
    lat: number;
    lng: number;
}

/**
 * Assistance request document stored in Firestore `requests/{requestId}`
 */
export interface AssistanceRequest {
    requestId: string;
    createdBy: string;
    assignedVolunteer?: string | null;
    status: 'open' | 'matched' | 'closed';
    description: string;
    location: GeoLocation;
    environmentAnalysis?: EnvironmentAnalysis;
    createdAt: Timestamp;
    closedAt?: Timestamp | null;
}

// ── Firestore Sub-collection: messages/{requestId}/items/{messageId} ─

/**
 * Message type enum
 */
export enum MessageType {
    TEXT = 'text',
    IMAGE = 'image',
    LOCATION = 'location',
    SYSTEM = 'system',
}

/**
 * Message document stored in Firestore `messages/{requestId}/items/{messageId}`
 */
export interface Message {
    messageId: string;
    senderId: string;
    text: string;
    timestamp: Timestamp;
    type: 'text' | 'image' | 'location' | 'system';
}

// ── API helpers ──────────────────────────────────────────────────────

/**
 * API Response wrapper
 */
export interface ApiResponse<T> {
    success: boolean;
    data?: T;
    error?: string;
    code?: string;
    timestamp: string;
}

/**
 * Paginated response
 */
export interface PaginatedResponse<T> extends ApiResponse<T[]> {
    pagination: {
        page: number;
        limit: number;
        total: number;
        pages: number;
    };
}

/**
 * Auth credentials
 */
export interface AuthCredentials {
    email: string;
    password: string;
}

/**
 * Custom claims
 */
export interface CustomClaims {
    role?: UserRole;
    permissions?: string[];
    [key: string]: any;
}

// ── Analytics ────────────────────────────────────────────────────────

/**
 * Daily analytics document stored in `analytics/daily_YYYYMMDD`
 */
export interface DailyAnalytics {
    date: string;                 // "YYYYMMDD"
    totalRequests: number;        // new requests created
    matchedRequests: number;      // requests that moved to "matched"
    closedRequests: number;       // requests that moved to "closed"
    highRiskReports: number;      // requests with riskLevel === "high"
    updatedAt: Timestamp;
}

// ── Re-export Timestamp for convenience ──────────────────────────────
export { Timestamp };
