/**
 * contracts/schemas.ts
 * ────────────────────
 * Phase 9 — Collaboration Contracts
 *
 * Canonical JSON response schemas shared between backend and Flutter.
 *
 * Rules:
 *  • All timestamps are ISO 8601 strings (e.g. "2026-02-19T14:30:00.000Z")
 *  • Enum values are always **lowercase** strings
 *  • Field names are **camelCase**
 *  • Every response wraps in { success, data?, timestamp? } or the ErrorResponse
 */

// ─── Shared primitives ──────────────────────────────────────────────

/** ISO 8601 date-time string */
export type ISO8601 = string; // "2026-02-19T14:30:00.000Z"

/** Lowercase enum types used across the API */
export type UserRoleEnum = 'citizen' | 'volunteer' | 'admin';
export type RequestStatusEnum = 'open' | 'matched' | 'closed';
export type RiskLevelEnum = 'low' | 'medium' | 'high';
export type MessageTypeEnum = 'text' | 'image' | 'location' | 'system';

// ─── Reusable sub-objects ───────────────────────────────────────────

export interface GeoLocationSchema {
    lat: number;
    lng: number;
}

export interface EnvironmentAnalysisSchema {
    riskLevel: RiskLevelEnum;
    summary: string;
    recommendation: string;
}

// ─── 1. ErrorResponse ───────────────────────────────────────────────

/**
 * Unified error envelope returned by **every** failed API call.
 *
 * HTTP status codes:
 *  400 — Validation / bad input
 *  401 — Authentication errors
 *  403 — Authorisation / role errors
 *  404 — Resource not found
 *  500 — Internal server error
 */
export interface ErrorResponse {
    success: false;
    error: {
        /** Machine-readable error code (UPPER_SNAKE_CASE) */
        code: string;
        /** Human-readable description */
        message: string;
        /** Optional extra context (validation field errors, stack in dev) */
        details?: unknown;
    };
}

/**
 * Known error codes produced by the backend.
 * Flutter can switch on these for localised messages.
 */
export type ErrorCode =
    | 'VALIDATION_ERROR'
    | 'NO_TOKEN'
    | 'EMPTY_TOKEN'
    | 'TOKEN_EXPIRED'
    | 'TOKEN_REVOKED'
    | 'MALFORMED_TOKEN'
    | 'INVALID_TOKEN'
    | 'AUTH_ERROR'
    | 'NOT_AUTHENTICATED'
    | 'ROLE_NOT_FOUND'
    | 'INSUFFICIENT_PERMISSIONS'
    | 'UNAUTHORIZED'
    | 'INVALID_INPUT'
    | 'EMAIL_EXISTS'
    | 'INVALID_EMAIL'
    | 'WEAK_PASSWORD'
    | 'USER_NOT_FOUND'
    | 'REQUEST_NOT_FOUND'
    | 'NO_ROUTE_FOUND'
    | 'ROUTE_NOT_FOUND'
    | 'CREATE_REQUEST_ERROR'
    | 'GET_REQUESTS_ERROR'
    | 'GET_REQUEST_ERROR'
    | 'UPDATE_REQUEST_ERROR'
    | 'DELETE_REQUEST_ERROR'
    | 'ACCEPT_REQUEST_ERROR'
    | 'CLOSE_REQUEST_ERROR'
    | 'INTERNAL_SERVER_ERROR'
    | 'ERROR';

// ─── 2. RequestResponse ─────────────────────────────────────────────

/**
 * Returned by:
 *  • POST   /api/requests          (201)
 *  • GET    /api/requests/:id       (200)
 *  • PATCH  /api/requests/:id       (200)
 *  • POST   /api/requests/:id/accept (200)
 *  • POST   /api/requests/:id/close  (200)
 */
export interface AssistanceRequestData {
    requestId: string;
    createdBy: string;
    assignedVolunteer: string | null;
    status: RequestStatusEnum;
    description: string;
    location: GeoLocationSchema;
    environmentAnalysis?: EnvironmentAnalysisSchema;
    createdAt: ISO8601;
    closedAt: ISO8601 | null;
}

export interface RequestResponse {
    success: true;
    data: AssistanceRequestData;
    timestamp: ISO8601;
}

/**
 * Returned by GET /api/requests (list)
 */
export interface RequestListResponse {
    success: true;
    data: AssistanceRequestData[];
    count: number;
    timestamp: ISO8601;
}

// ─── 3. AcceptResponse ──────────────────────────────────────────────

/**
 * POST /api/requests/:id/accept returns the updated request
 * with status "matched" and assignedVolunteer set.
 *
 * This is the same shape as RequestResponse but documented
 * separately for Flutter clarity.
 */
export interface AcceptResponse {
    success: true;
    data: AssistanceRequestData & {
        status: 'matched';
        assignedVolunteer: string; // guaranteed non-null after accept
    };
    timestamp: ISO8601;
}

// ─── 4. AnalyzeResponse ─────────────────────────────────────────────

/**
 * Returned by:
 *  • POST /api/analyze/image
 *  • POST /api/analyze/scene
 *  • POST /api/analyze/text
 *  • POST /api/analyze/object
 */
export interface AnalyzeResponse {
    success: true;
    data: EnvironmentAnalysisSchema | TextAnalysisData | ObjectDetectionData;
}

/** POST /api/analyze/image and /scene */
export interface ImageAnalysisData extends EnvironmentAnalysisSchema {
    riskLevel: RiskLevelEnum;
    summary: string;
    recommendation: string;
}

/** POST /api/analyze/text */
export interface TextAnalysisData {
    text: string;
    confidence?: number;
}

/** POST /api/analyze/object */
export interface ObjectDetectionData {
    objects: DetectedObject[];
}

export interface DetectedObject {
    name: string;
    confidence: number;
    boundingBox?: {
        x: number;
        y: number;
        width: number;
        height: number;
    };
}

// ─── 5. RouteResponse ───────────────────────────────────────────────

/**
 * Returned by POST /api/route
 */
export interface RouteStepSchema {
    instruction: string;
    distanceMeters: number;
    durationSeconds: number;
}

export interface RouteData {
    distanceKm: number;
    estimatedMinutes: number;
    polyline: string;
    summary: string;
    steps: RouteStepSchema[];
}

export interface RouteResponse {
    success: true;
    data: RouteData;
    timestamp: ISO8601;
}

// ─── 6. MessageResponse ─────────────────────────────────────────────

/**
 * Returned by POST /api/requests/:id/messages (201)
 */
export interface MessageData {
    messageId: string;
    senderId: string;
    text: string;
    timestamp: ISO8601;
    type: MessageTypeEnum;
}

export interface MessageResponse {
    success: true;
    data: MessageData;
    timestamp: ISO8601;
}

/**
 * Returned by GET /api/requests/:id/messages
 */
export interface MessageListResponse {
    success: true;
    data: MessageData[];
    count: number;
    timestamp: ISO8601;
}

// ─── 7. Auth responses ──────────────────────────────────────────────

export interface SignUpResponseData {
    uid: string;
    email: string;
    displayName?: string;
}

export interface SignUpResponse {
    success: true;
    data: SignUpResponseData;
}

export interface SignInResponseData {
    uid: string;
    email: string;
    customToken: string;
}

export interface SignInResponse {
    success: true;
    data: SignInResponseData;
}

export interface VerifyTokenResponseData {
    uid: string;
    email: string;
    valid: true;
}

export interface VerifyTokenResponse {
    success: true;
    data: VerifyTokenResponseData;
}

// ─── 8. User responses ─────────────────────────────────────────────

export interface UserData {
    uid: string;
    name?: string;
    email?: string;
    displayName?: string;
    role: UserRoleEnum;
    activeRequestId?: string | null;
    photoURL?: string | null;
    createdAt: ISO8601;
    updatedAt?: ISO8601;
}

export interface UserResponse {
    success: true;
    data: UserData;
}
