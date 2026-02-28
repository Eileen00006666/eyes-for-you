import { Router, Request, Response, NextFunction } from 'express';
import { getFirestore, getAuth } from '../config/firebase';
import { authenticateToken, AuthenticatedRequest } from '../middleware/auth';
import { AppError } from '../utils/errorHandler';

const router = Router();

/**
 * GET /api/users/:uid
 * Get user profile
 */
router.get('/:uid', authenticateToken, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
        const { uid } = req.params;

        // Verify user is accessing their own data or is admin
        if (req.uid !== uid) {
            throw new AppError('Unauthorized', 403, 'UNAUTHORIZED');
        }

        const db = getFirestore();
        const userDoc = await db.collection('users').doc(uid).get();

        if (!userDoc.exists) {
            throw new AppError('User not found', 404, 'USER_NOT_FOUND');
        }

        res.json({
            success: true,
            data: { uid, ...userDoc.data() },
        });
    } catch (error: any) {
        next(error);
    }
});

/**
 * POST /api/users
 * Create or update user profile in Firestore
 */
router.post('/', authenticateToken, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
        const { displayName, photoURL, role, metadata } = req.body;
        const uid = req.uid!;

        const db = getFirestore();
        const userRef = db.collection('users').doc(uid);

        const userData = {
            uid,
            displayName: displayName || '',
            photoURL: photoURL || null,
            role: role || 'user',
            metadata: metadata || {},
            createdAt: new Date(),
            updatedAt: new Date(),
        };

        await userRef.set(userData, { merge: true });

        res.status(201).json({
            success: true,
            data: userData,
        });
    } catch (error: any) {
        next(error);
    }
});

/**
 * PUT /api/users/:uid
 * Update user profile
 */
router.put('/:uid', authenticateToken, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
        const { uid } = req.params;

        if (req.uid !== uid) {
            throw new AppError('Unauthorized', 403, 'UNAUTHORIZED');
        }

        const db = getFirestore();
        const updateData = {
            ...req.body,
            updatedAt: new Date(),
        };

        await db.collection('users').doc(uid).update(updateData);

        const updatedDoc = await db.collection('users').doc(uid).get();

        res.json({
            success: true,
            data: { uid, ...updatedDoc.data() },
        });
    } catch (error: any) {
        if (error.code === 'not-found') {
            next(new AppError('User not found', 404, 'USER_NOT_FOUND'));
        } else {
            next(error);
        }
    }
});

/**
 * DELETE /api/users/:uid
 * Delete user account
 */
router.delete('/:uid', authenticateToken, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
        const { uid } = req.params;

        if (req.uid !== uid) {
            throw new AppError('Unauthorized', 403, 'UNAUTHORIZED');
        }

        const auth = getAuth();
        const db = getFirestore();

        // Delete Firebase Auth user
        await auth.deleteUser(uid);

        // Delete Firestore user document
        await db.collection('users').doc(uid).delete();

        res.json({
            success: true,
            data: { message: 'User account deleted successfully' },
        });
    } catch (error: any) {
        if (error.code === 'auth/user-not-found') {
            next(new AppError('User not found', 404, 'USER_NOT_FOUND'));
        } else {
            next(error);
        }
    }
});

export default router;
