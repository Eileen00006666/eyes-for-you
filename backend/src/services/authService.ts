import { getAuth } from '../config/firebase';
import { AppError } from '../utils/errorHandler';

export interface AuthUser {
    uid: string;
    email: string;
    displayName: string;
    photoURL: string | null;
}

export class AuthService {
    /**
     * Create a new user
     */
    async createUser(
        email: string,
        password: string,
        displayName?: string
    ): Promise<AuthUser> {
        try {
            const userRecord = await getAuth().createUser({
                email,
                password,
                displayName: displayName || '',
            });

            return {
                uid: userRecord.uid,
                email: userRecord.email || '',
                displayName: userRecord.displayName || '',
                photoURL: userRecord.photoURL || null,
            };
        } catch (error: any) {
            if (error.code === 'auth/email-already-exists') {
                throw new AppError('Email already in use', 400, 'EMAIL_EXISTS');
            } else if (error.code === 'auth/invalid-email') {
                throw new AppError('Invalid email address', 400, 'INVALID_EMAIL');
            } else if (error.code === 'auth/weak-password') {
                throw new AppError('Password is too weak', 400, 'WEAK_PASSWORD');
            }
            throw error;
        }
    }

    /**
     * Get user by email
     */
    async getUserByEmail(email: string): Promise<AuthUser> {
        try {
            const userRecord = await getAuth().getUserByEmail(email);
            return {
                uid: userRecord.uid,
                email: userRecord.email || '',
                displayName: userRecord.displayName || '',
                photoURL: userRecord.photoURL || null,
            };
        } catch (error: any) {
            if (error.code === 'auth/user-not-found') {
                throw new AppError('User not found', 404, 'USER_NOT_FOUND');
            }
            throw error;
        }
    }

    /**
     * Get user by UID
     */
    async getUserById(uid: string): Promise<AuthUser> {
        try {
            const userRecord = await getAuth().getUser(uid);
            return {
                uid: userRecord.uid,
                email: userRecord.email || '',
                displayName: userRecord.displayName || '',
                photoURL: userRecord.photoURL || null,
            };
        } catch (error: any) {
            if (error.code === 'auth/user-not-found') {
                throw new AppError('User not found', 404, 'USER_NOT_FOUND');
            }
            throw error;
        }
    }

    /**
     * Update user
     */
    async updateUser(uid: string, data: Partial<AuthUser>): Promise<AuthUser> {
        try {
            const userRecord = await getAuth().updateUser(uid, {
                email: data.email,
                displayName: data.displayName,
                photoURL: data.photoURL || undefined,
            });

            return {
                uid: userRecord.uid,
                email: userRecord.email || '',
                displayName: userRecord.displayName || '',
                photoURL: userRecord.photoURL || null,
            };
        } catch (error: any) {
            if (error.code === 'auth/user-not-found') {
                throw new AppError('User not found', 404, 'USER_NOT_FOUND');
            }
            throw error;
        }
    }

    /**
     * Delete user
     */
    async deleteUser(uid: string): Promise<void> {
        try {
            await getAuth().deleteUser(uid);
        } catch (error: any) {
            if (error.code === 'auth/user-not-found') {
                throw new AppError('User not found', 404, 'USER_NOT_FOUND');
            }
            throw error;
        }
    }

    /**
     * Create custom token
     */
    async createCustomToken(uid: string): Promise<string> {
        try {
            return await getAuth().createCustomToken(uid);
        } catch (error) {
            console.error(`Error creating custom token for ${uid}:`, error);
            throw new AppError('Failed to create token', 500, 'TOKEN_ERROR');
        }
    }

    /**
     * Set custom claims
     */
    async setCustomClaims(uid: string, claims: Record<string, any>): Promise<void> {
        try {
            await getAuth().setCustomUserClaims(uid, claims);
        } catch (error: any) {
            if (error.code === 'auth/user-not-found') {
                throw new AppError('User not found', 404, 'USER_NOT_FOUND');
            }
            throw error;
        }
    }
}

export default new AuthService();
