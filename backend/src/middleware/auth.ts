import { Request, Response, NextFunction } from 'express';
import { getAuth, getFirestore } from '../config/firebase';
import { AppError } from '../utils/errorHandler';

/**
 * Authenticated request with decoded Firebase user + Firestore role
 */
export interface AuthenticatedRequest extends Request {
    uid?: string;
    user?: {
        uid: string;
        email?: string;
        role?: string;
        displayName?: string;
        [key: string]: any;
    };
}

/**
 * verifyAuth — Core authentication middleware
 *
 * 1. Extracts Bearer token from Authorization header
 * 2. Verifies token using admin.auth().verifyIdToken()
 * 3. Fetches user document from Firestore to get role
 * 4. Attaches full user info to req.user
 */
export async function verifyAuth(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        // 1. Extract Bearer token
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            throw new AppError(
                'No authorization token provided. Use "Authorization: Bearer <token>"',
                401,
                'NO_TOKEN'
            );
        }

        const token = authHeader.split('Bearer ')[1];

        if (!token || token.trim() === '') {
            throw new AppError('Authorization token is empty', 401, 'EMPTY_TOKEN');
        }

        // 2. Verify token with Firebase Auth
        let decodedToken;
        try {
            decodedToken = await getAuth().verifyIdToken(token);
        } catch (firebaseError: any) {
            if (firebaseError.code === 'auth/id-token-expired') {
                throw new AppError('Token has expired', 401, 'TOKEN_EXPIRED');
            }
            if (firebaseError.code === 'auth/id-token-revoked') {
                throw new AppError('Token has been revoked', 401, 'TOKEN_REVOKED');
            }
            if (firebaseError.code === 'auth/argument-error') {
                throw new AppError('Malformed token', 401, 'MALFORMED_TOKEN');
            }
            throw new AppError('Invalid authentication token', 401, 'INVALID_TOKEN');
        }

        // 3. Fetch user role from Firestore
        const authReq = req as AuthenticatedRequest;
        authReq.uid = decodedToken.uid;

        let firestoreRole: string | undefined;
        try {
            const userDoc = await getFirestore()
                .collection('users')
                .doc(decodedToken.uid)
                .get();

            if (userDoc.exists) {
                const userData = userDoc.data();
                firestoreRole = userData?.role;
            }
        } catch (dbError) {
            // Log but don't block auth — Firestore may be temporarily unavailable
            console.warn('Could not fetch user role from Firestore:', dbError);
        }

        // 4. Attach decoded token + role to req.user
        authReq.user = {
            uid: decodedToken.uid,
            email: decodedToken.email,
            displayName: decodedToken.name || decodedToken.displayName,
            role: firestoreRole || decodedToken.role || 'user',
            emailVerified: decodedToken.email_verified,
            picture: decodedToken.picture,
        };

        next();
    } catch (error: any) {
        if (error instanceof AppError) {
            return next(error);
        }
        next(new AppError('Authentication failed', 401, 'AUTH_ERROR'));
    }
}

// Aliases for backward compatibility
export const authenticateToken = verifyAuth;
export const authenticate = verifyAuth;

