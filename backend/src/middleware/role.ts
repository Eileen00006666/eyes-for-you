import { Request, Response, NextFunction } from 'express';
import { getFirestore } from '../config/firebase';
import { AppError } from '../utils/errorHandler';
import { AuthenticatedRequest } from './auth';

/**
 * requireRole — Role-based access control middleware
 *
 * Must be used AFTER verifyAuth middleware.
 * Checks the user's role (already attached to req.user by verifyAuth)
 * against the list of allowed roles. If the role doesn't match,
 * re-fetches from Firestore as a fallback, then blocks if still mismatched.
 *
 * @param allowedRoles - One or more role strings that are permitted
 *
 * Usage:
 *   router.get('/admin', verifyAuth, requireRole('admin'), handler);
 *   router.get('/help',  verifyAuth, requireRole('volunteer', 'admin'), handler);
 */
export function requireRole(...allowedRoles: string[]) {
    return async (req: Request, res: Response, next: NextFunction) => {
        try {
            const authReq = req as AuthenticatedRequest;

            // Must be used after verifyAuth
            if (!authReq.user || !authReq.user.uid) {
                throw new AppError(
                    'Authentication required. Use verifyAuth middleware before requireRole.',
                    401,
                    'NOT_AUTHENTICATED'
                );
            }

            let userRole = authReq.user.role;

            // If role is missing or is the default 'user', re-check Firestore
            if (!userRole || userRole === 'user') {
                try {
                    const userDoc = await getFirestore()
                        .collection('users')
                        .doc(authReq.user.uid)
                        .get();

                    if (userDoc.exists) {
                        const userData = userDoc.data();
                        userRole = userData?.role;
                        // Update req.user with fresh role
                        authReq.user.role = userRole;
                    }
                } catch (dbError) {
                    console.warn('Could not re-fetch user role from Firestore:', dbError);
                }
            }

            // Block if no role found
            if (!userRole) {
                throw new AppError(
                    'User role not found. Please complete your profile registration.',
                    403,
                    'ROLE_NOT_FOUND'
                );
            }

            // Block if role doesn't match any of the allowed roles
            if (!allowedRoles.includes(userRole)) {
                throw new AppError(
                    `Access denied. Required role: ${allowedRoles.join(' or ')}. Your role: ${userRole}`,
                    403,
                    'INSUFFICIENT_PERMISSIONS'
                );
            }

            // Role matches — proceed
            next();
        } catch (error) {
            next(error);
        }
    };
}

/**
 * checkRole — Alias for requireRole (backward compatibility)
 * Accepts an array instead of rest params.
 *
 * Usage:
 *   router.get('/admin', verifyAuth, checkRole(['admin']), handler);
 */
export function checkRole(allowedRoles: string[]) {
    return requireRole(...allowedRoles);
}

// ── Convenience middleware for common roles ──────────────────────────

/** Require admin role */
export function requireAdmin(req: Request, res: Response, next: NextFunction) {
    return requireRole('admin')(req, res, next);
}

/** Require blind_user role */
export function requireBlindUser(req: Request, res: Response, next: NextFunction) {
    return requireRole('blind_user')(req, res, next);
}

/** Require volunteer role */
export function requireVolunteer(req: Request, res: Response, next: NextFunction) {
    return requireRole('volunteer')(req, res, next);
}

/** Require any of the specified roles */
export function requireAnyRole(...roles: string[]) {
    return requireRole(...roles);
}
