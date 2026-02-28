import { Router, Request, Response, NextFunction } from 'express';
import { getAuth } from '../config/firebase';
import { AppError } from '../utils/errorHandler';

const router = Router();

interface SignUpRequest {
    email: string;
    password: string;
    displayName?: string;
}

interface SignInRequest {
    email: string;
    password: string;
}

/**
 * POST /api/auth/signup
 * Create a new user account
 */
router.post('/signup', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { email, password, displayName } = req.body as SignUpRequest;

        if (!email || !password) {
            throw new AppError('Email and password are required', 400, 'INVALID_INPUT');
        }

        const userRecord = await getAuth().createUser({
            email,
            password,
            displayName: displayName || '',
        });

        res.status(201).json({
            success: true,
            data: {
                uid: userRecord.uid,
                email: userRecord.email,
                displayName: userRecord.displayName,
            },
        });
    } catch (error: any) {
        if (error.code === 'auth/email-already-exists') {
            next(new AppError('Email already in use', 400, 'EMAIL_EXISTS'));
        } else if (error.code === 'auth/invalid-email') {
            next(new AppError('Invalid email address', 400, 'INVALID_EMAIL'));
        } else if (error.code === 'auth/weak-password') {
            next(new AppError('Password is too weak', 400, 'WEAK_PASSWORD'));
        } else {
            next(error);
        }
    }
});

/**
 * POST /api/auth/signin
 * Sign in with email and password (returns custom token)
 */
router.post('/signin', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { email, password } = req.body as SignInRequest;

        if (!email || !password) {
            throw new AppError('Email and password are required', 400, 'INVALID_INPUT');
        }

        // Get user by email
        const userRecord = await getAuth().getUserByEmail(email);

        // Create a custom token for the user
        const customToken = await getAuth().createCustomToken(userRecord.uid);

        res.json({
            success: true,
            data: {
                uid: userRecord.uid,
                email: userRecord.email,
                customToken,
            },
        });
    } catch (error: any) {
        if (error.code === 'auth/user-not-found') {
            next(new AppError('User not found', 404, 'USER_NOT_FOUND'));
        } else {
            next(error);
        }
    }
});

/**
 * POST /api/auth/verify-token
 * Verify an ID token
 */
router.post('/verify-token', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { token } = req.body as { token: string };

        if (!token) {
            throw new AppError('Token is required', 400, 'INVALID_INPUT');
        }

        const decodedToken = await getAuth().verifyIdToken(token);

        res.json({
            success: true,
            data: {
                uid: decodedToken.uid,
                email: decodedToken.email,
                valid: true,
            },
        });
    } catch (error: any) {
        next(new AppError('Invalid or expired token', 401, 'INVALID_TOKEN'));
    }
});

/**
 * POST /api/auth/refresh-token
 * Create a custom token for a user
 */
router.post('/refresh-token', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { uid } = req.body as { uid: string };

        if (!uid) {
            throw new AppError('User ID is required', 400, 'INVALID_INPUT');
        }

        const customToken = await getAuth().createCustomToken(uid);

        res.json({
            success: true,
            data: { customToken },
        });
    } catch (error: any) {
        next(error);
    }
});

export default router;
