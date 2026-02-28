import axios, { AxiosError } from 'axios';
import { AppError } from '../utils/errorHandler';
import { EnvironmentAnalysis, GeoLocation } from '../types';

// ── Configuration ────────────────────────────────────────────────────

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-1.5-flash';
const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';
const REQUEST_TIMEOUT_MS = parseInt(process.env.AI_TIMEOUT_MS || '15000', 10);

// ── Input / Output types ─────────────────────────────────────────────

export interface AnalyzeEnvironmentInput {
    description: string;
    imageUrl?: string;
    location?: GeoLocation;
}

export interface AnalyzeEnvironmentResult extends EnvironmentAnalysis {
    // riskLevel, summary, recommendation  (inherited from EnvironmentAnalysis)
    raw?: string; // raw Gemini response for debugging
}

// ── Fallback when the AI call fails ──────────────────────────────────

const FALLBACK_ANALYSIS: AnalyzeEnvironmentResult = {
    riskLevel: 'medium',
    summary: 'Unable to complete environment analysis. Defaulting to medium risk.',
    recommendation:
        'Proceed with caution. A volunteer should verify the environment before the user continues.',
};

// ── Prompt builder ───────────────────────────────────────────────────

function buildPrompt(input: AnalyzeEnvironmentInput): string {
    const locationStr = input.location
        ? `Location coordinates: lat ${input.location.lat}, lng ${input.location.lng}.`
        : 'Location not provided.';

    return `
You are an accessibility and safety analysis assistant for visually impaired users.

Analyze the following environment information and return a JSON object with EXACTLY these three fields:
- "riskLevel": one of "low", "medium", or "high"
- "summary": a 1-3 sentence summary of the environment and potential hazards
- "recommendation": a 1-2 sentence actionable recommendation for the user or their volunteer assistant

Context:
- User description: "${input.description}"
${input.imageUrl ? `- An image of the environment is available at: ${input.imageUrl}` : '- No image provided.'}
- ${locationStr}

Respond ONLY with the raw JSON object. No markdown, no code fences, no extra text.
`.trim();
}

// ── Parse Gemini response ────────────────────────────────────────────

function parseGeminiResponse(raw: string): AnalyzeEnvironmentResult {
    // Strip markdown code fences if Gemini adds them despite instructions
    let cleaned = raw.trim();
    if (cleaned.startsWith('```')) {
        cleaned = cleaned.replace(/^```(?:json)?\s*/, '').replace(/\s*```$/, '');
    }

    let parsed: any;
    try {
        parsed = JSON.parse(cleaned);
    } catch {
        console.error('Failed to parse Gemini JSON. Raw response:', raw);
        return { ...FALLBACK_ANALYSIS, raw };
    }

    // Validate required fields
    const validRisks = ['low', 'medium', 'high'];
    const riskLevel = validRisks.includes(parsed.riskLevel) ? parsed.riskLevel : 'medium';

    return {
        riskLevel,
        summary: typeof parsed.summary === 'string' ? parsed.summary : FALLBACK_ANALYSIS.summary,
        recommendation:
            typeof parsed.recommendation === 'string'
                ? parsed.recommendation
                : FALLBACK_ANALYSIS.recommendation,
        raw,
    };
}

// ── Main function: analyzeEnvironment ────────────────────────────────

/**
 * Analyze an environment for accessibility risks using Google Gemini.
 *
 * Accepts a description (required), optional imageUrl, and optional location.
 * On any failure (timeout, bad response, network error) returns a safe
 * fallback with riskLevel = "medium".
 */
export async function analyzeEnvironment(
    input: AnalyzeEnvironmentInput
): Promise<AnalyzeEnvironmentResult> {
    // Guard: API key must be configured
    if (!GEMINI_API_KEY) {
        console.warn('GEMINI_API_KEY not set — returning fallback analysis.');
        return { ...FALLBACK_ANALYSIS };
    }

    const prompt = buildPrompt(input);

    // Build Gemini request parts
    const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [
        { text: prompt },
    ];

    // If an imageUrl is provided, fetch it and include as inline image
    if (input.imageUrl) {
        try {
            const imgResponse = await axios.get(input.imageUrl, {
                responseType: 'arraybuffer',
                timeout: REQUEST_TIMEOUT_MS,
            });
            const base64 = Buffer.from(imgResponse.data).toString('base64');
            const mimeType = imgResponse.headers['content-type'] || 'image/jpeg';
            parts.push({ inlineData: { mimeType, data: base64 } });
        } catch (imgError) {
            console.warn('Could not fetch image for analysis, continuing with text only:', imgError);
        }
    }

    try {
        const url = `${GEMINI_BASE_URL}/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`;

        const response = await axios.post(
            url,
            {
                contents: [{ parts }],
                generationConfig: {
                    temperature: 0.3,
                    maxOutputTokens: 512,
                },
            },
            {
                timeout: REQUEST_TIMEOUT_MS,
                headers: { 'Content-Type': 'application/json' },
            }
        );

        // Extract text from Gemini response
        const candidates = response.data?.candidates;
        if (!candidates || candidates.length === 0) {
            console.warn('Gemini returned no candidates — returning fallback.');
            return { ...FALLBACK_ANALYSIS };
        }

        const rawText: string =
            candidates[0]?.content?.parts?.[0]?.text || '';

        if (!rawText) {
            console.warn('Gemini returned empty text — returning fallback.');
            return { ...FALLBACK_ANALYSIS };
        }

        return parseGeminiResponse(rawText);
    } catch (error: unknown) {
        // ── Timeout handling ─────────────────────────────────────────
        if (axios.isAxiosError(error)) {
            const axiosErr = error as AxiosError;

            if (axiosErr.code === 'ECONNABORTED' || axiosErr.code === 'ETIMEDOUT') {
                console.error(`Gemini API timed out after ${REQUEST_TIMEOUT_MS}ms`);
                return { ...FALLBACK_ANALYSIS, summary: 'AI analysis timed out. Defaulting to medium risk.' };
            }

            const status = axiosErr.response?.status;
            if (status === 429) {
                console.error('Gemini API rate limited (429).');
                return { ...FALLBACK_ANALYSIS, summary: 'AI service is temporarily busy. Defaulting to medium risk.' };
            }
            if (status && status >= 500) {
                console.error(`Gemini API server error (${status}).`);
                return { ...FALLBACK_ANALYSIS, summary: 'AI service is unavailable. Defaulting to medium risk.' };
            }

            console.error('Gemini API request failed:', axiosErr.message);
        } else {
            console.error('Unexpected error calling Gemini:', error);
        }

        // ── Fallback on any unhandled error ──────────────────────────
        return { ...FALLBACK_ANALYSIS };
    }
}

// ── Legacy / additional helpers (kept for backward compat) ───────────

export interface ImageAnalysis {
    description: string;
    objects: string[];
    confidence: number;
    timestamp: Date;
}

export interface TextExtraction {
    text: string;
    confidence: number;
    language?: string;
}

export interface ObjectDetection {
    objects: Array<{
        name: string;
        confidence: number;
        boundingBox?: { x: number; y: number; width: number; height: number };
    }>;
}

/** Analyze an image (delegates to analyzeEnvironment internally) */
export async function analyzeImage(
    imageUrl: string,
    requestId?: string
): Promise<ImageAnalysis> {
    const result = await analyzeEnvironment({
        description: `Image analysis for request ${requestId || 'unknown'}`,
        imageUrl,
    });

    return {
        description: result.summary,
        objects: [],
        confidence: result.riskLevel === 'high' ? 0.95 : result.riskLevel === 'medium' ? 0.75 : 0.55,
        timestamp: new Date(),
    };
}

/** Analyze a scene with optional context */
export async function analyzeScene(
    imageUrl: string,
    context?: string
): Promise<ImageAnalysis> {
    const result = await analyzeEnvironment({
        description: context || 'Scene analysis',
        imageUrl,
    });

    return {
        description: result.summary,
        objects: [],
        confidence: result.riskLevel === 'high' ? 0.95 : result.riskLevel === 'medium' ? 0.75 : 0.55,
        timestamp: new Date(),
    };
}

/** Extract text from an image (OCR) — calls Gemini with a text-extraction prompt */
export async function extractText(imageUrl: string): Promise<TextExtraction> {
    if (!GEMINI_API_KEY) {
        return { text: '', confidence: 0, language: 'en' };
    }

    try {
        // Fetch image
        const imgResponse = await axios.get(imageUrl, {
            responseType: 'arraybuffer',
            timeout: REQUEST_TIMEOUT_MS,
        });
        const base64 = Buffer.from(imgResponse.data).toString('base64');
        const mimeType = imgResponse.headers['content-type'] || 'image/jpeg';

        const url = `${GEMINI_BASE_URL}/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`;

        const response = await axios.post(
            url,
            {
                contents: [
                    {
                        parts: [
                            { text: 'Extract all visible text from this image. Return only the text, nothing else.' },
                            { inlineData: { mimeType, data: base64 } },
                        ],
                    },
                ],
            },
            { timeout: REQUEST_TIMEOUT_MS }
        );

        const text = response.data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        return { text: text.trim(), confidence: text ? 0.9 : 0, language: 'en' };
    } catch (error) {
        console.error('Error extracting text:', error);
        return { text: '', confidence: 0, language: 'en' };
    }
}

/** Detect objects in an image — calls Gemini with an object detection prompt */
export async function detectObjects(imageUrl: string): Promise<ObjectDetection> {
    if (!GEMINI_API_KEY) {
        return { objects: [] };
    }

    try {
        const imgResponse = await axios.get(imageUrl, {
            responseType: 'arraybuffer',
            timeout: REQUEST_TIMEOUT_MS,
        });
        const base64 = Buffer.from(imgResponse.data).toString('base64');
        const mimeType = imgResponse.headers['content-type'] || 'image/jpeg';

        const url = `${GEMINI_BASE_URL}/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`;

        const response = await axios.post(
            url,
            {
                contents: [
                    {
                        parts: [
                            {
                                text: 'List all objects visible in this image. Return a JSON array of objects with "name" (string) and "confidence" (number 0-1). Return ONLY the JSON array.',
                            },
                            { inlineData: { mimeType, data: base64 } },
                        ],
                    },
                ],
            },
            { timeout: REQUEST_TIMEOUT_MS }
        );

        const raw = response.data?.candidates?.[0]?.content?.parts?.[0]?.text || '[]';
        let cleaned = raw.trim().replace(/^```(?:json)?\s*/, '').replace(/\s*```$/, '');
        const objects = JSON.parse(cleaned);
        return { objects: Array.isArray(objects) ? objects : [] };
    } catch (error) {
        console.error('Error detecting objects:', error);
        return { objects: [] };
    }
}
