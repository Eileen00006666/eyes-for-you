/**
 * Utility helper functions
 */

/**
 * Format error response
 */
export function formatErrorResponse(error: any) {
    return {
        error: error.message || 'An error occurred',
        code: error.code || 'UNKNOWN_ERROR',
        timestamp: new Date().toISOString(),
    };
}

/**
 * Format success response
 */
export function formatSuccessResponse<T>(data: T, message: string = 'Success') {
    return {
        success: true,
        data,
        message,
        timestamp: new Date().toISOString(),
    };
}

/**
 * Sleep for specified milliseconds
 */
export function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Retry function with exponential backoff
 */
export async function retryWithBackoff<T>(
    fn: () => Promise<T>,
    maxRetries: number = 3,
    baseDelay: number = 1000
): Promise<T> {
    let lastError: any;

    for (let i = 0; i < maxRetries; i++) {
        try {
            return await fn();
        } catch (error) {
            lastError = error;
            if (i < maxRetries - 1) {
                const delay = baseDelay * Math.pow(2, i);
                await sleep(delay);
            }
        }
    }

    throw lastError;
}

/**
 * Generate timestamp string
 */
export function getTimestamp(): string {
    return new Date().toISOString();
}

/**
 * Convert Firestore timestamp to Date
 */
export function firestoreTimestampToDate(timestamp: any): Date {
    if (!timestamp) return new Date();
    if (timestamp instanceof Date) return timestamp;
    if (timestamp.toDate && typeof timestamp.toDate === 'function') {
        return timestamp.toDate();
    }
    return new Date(timestamp);
}
