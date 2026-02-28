import { getFirestore } from '../config/firebase';

export interface UserData {
    uid: string;
    email: string;
    displayName: string;
    photoURL: string | null;
    role: string;
    metadata: Record<string, any>;
}

export class UserService {
    private db = getFirestore();

    /**
     * Get user by UID
     */
    async getUserById(uid: string): Promise<UserData | null> {
        try {
            const doc = await this.db.collection('users').doc(uid).get();
            return doc.exists ? (doc.data() as UserData) : null;
        } catch (error) {
            console.error(`Error getting user ${uid}:`, error);
            throw error;
        }
    }

    /**
     * Create user profile
     */
    async createUserProfile(uid: string, data: Partial<UserData>): Promise<UserData> {
        try {
            const userData: UserData = {
                uid,
                email: data.email || '',
                displayName: data.displayName || '',
                photoURL: data.photoURL || null,
                role: data.role || 'user',
                metadata: data.metadata || {},
            };

            await this.db.collection('users').doc(uid).set(userData);
            return userData;
        } catch (error) {
            console.error(`Error creating user profile for ${uid}:`, error);
            throw error;
        }
    }

    /**
     * Update user profile
     */
    async updateUserProfile(uid: string, data: Partial<UserData>): Promise<void> {
        try {
            await this.db.collection('users').doc(uid).update({
                ...data,
                updatedAt: new Date(),
            });
        } catch (error) {
            console.error(`Error updating user profile for ${uid}:`, error);
            throw error;
        }
    }

    /**
     * Delete user profile
     */
    async deleteUserProfile(uid: string): Promise<void> {
        try {
            await this.db.collection('users').doc(uid).delete();
        } catch (error) {
            console.error(`Error deleting user profile for ${uid}:`, error);
            throw error;
        }
    }

    /**
     * Get users by role
     */
    async getUsersByRole(role: string): Promise<UserData[]> {
        try {
            const snapshot = await this.db
                .collection('users')
                .where('role', '==', role)
                .get();

            return snapshot.docs.map((doc) => doc.data() as UserData);
        } catch (error) {
            console.error(`Error getting users by role ${role}:`, error);
            throw error;
        }
    }

    /**
     * Search users by display name
     */
    async searchUsersByName(query: string): Promise<UserData[]> {
        try {
            const snapshot = await this.db
                .collection('users')
                .where('displayName', '>=', query)
                .where('displayName', '<=', query + '\uf8ff')
                .limit(20)
                .get();

            return snapshot.docs.map((doc) => doc.data() as UserData);
        } catch (error) {
            console.error(`Error searching users by name:`, error);
            throw error;
        }
    }
}

export default new UserService();
