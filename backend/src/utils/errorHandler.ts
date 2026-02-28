import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';

// ── Unified error response shape ─────────────────────────────────────
//
//  {
//    "success": false,
//    "error": {
//      "code": "ERROR_CODE",
//      "message": "Human readable message"
//    }
//  }
// ─────────────────────────────────────────────────────────────────────

export interface ErrorResponseBody {
    success: false;
    error: {
        code: string;
        message: string;
        details?: unknown;
    };
}

export interface CustomError extends Error {
    statusCode?: number;
    code?: string;
}

/**
 * Central Express error-handling middleware.
 *
 * Converts every thrown error (including AppError, ZodError, and
 * unexpected errors) into the unified JSON envelope.
 */
export function errorHandler(
    err: CustomError | ZodError | Error,
    req: Request,
    res: Response,
    _next: NextFunction
): void {
    console.error('Error:', err);

    // ── Zod validation errors ────────────────────────────────────
    if (err instanceof ZodError) {
        const details = err.issues.map((issue) => ({
            field: issue.path.join('.'),
            message: issue.message,
        }));

        const body: ErrorResponseBody = {
            success: false,
            error: {
                code: 'VALIDATION_ERROR',
                message: 'Validation failed',
                details,
            },
        };
        res.status(400).json(body);
        return;
    }

    // ── AppError / known errors ──────────────────────────────────
    const statusCode = (err as CustomError).statusCode || 500;
    const code = (err as CustomError).code || 'INTERNAL_SERVER_ERROR';
    const message = err.message || 'Internal server error';

    const body: ErrorResponseBody = {
        success: false,
        error: {
            code,
            message,
            ...(process.env.NODE_ENV === 'development' && { details: err.stack }),
        },
    };

    res.status(statusCode).json(body);
}

/**
 * Helper: build an error response body without sending it.
 * Useful when routes need to respond directly (e.g. 404).
 */
export function buildErrorResponse(
    code: string,
    message: string,
    details?: unknown,
): ErrorResponseBody {
    return {
        success: false,
        error: { code, message, ...(details !== undefined && { details }) },
    };
}

export class AppError extends Error implements CustomError {
    statusCode: number;
    code: string;

    constructor(message: string, statusCode: number = 500, code: string = 'ERROR') {
        super(message);
        this.statusCode = statusCode;
        this.code = code;
        Object.setPrototypeOf(this, AppError.prototype);
    }
}
