import { getFirestore } from '../config/firebase';

export interface AuditLog {
    uid: string;
    action: string;
    previousData: Record<string, any> | null;
    newData: Record<string, any> | null;
    timestamp: Date;
}

export class AuditService {
    private db = getFirestore();

    /**
     * Log an action
     */
    async logAction(
        uid: string,
        action: string,
        previousData: Record<string, any> | null = null,
        newData: Record<string, any> | null = null
    ): Promise<string> {
        try {
            const log: AuditLog = {
                uid,
                action,
                previousData,
                newData,
                timestamp: new Date(),
            };

            const docRef = await this.db.collection('audit_logs').add(log);
            return docRef.id;
        } catch (error) {
            console.error('Error logging action:', error);
            throw error;
        }
    }

    /**
     * Get audit logs for a user
     */
    async getUserLogs(uid: string, limit: number = 50): Promise<AuditLog[]> {
        try {
            const snapshot = await this.db
                .collection('audit_logs')
                .where('uid', '==', uid)
                .orderBy('timestamp', 'desc')
                .limit(limit)
                .get();

            return snapshot.docs.map((doc) => doc.data() as AuditLog);
        } catch (error) {
            console.error(`Error getting logs for user ${uid}:`, error);
            throw error;
        }
    }

    /**
     * Get logs by action type
     */
    async getLogsByAction(action: string, limit: number = 50): Promise<AuditLog[]> {
        try {
            const snapshot = await this.db
                .collection('audit_logs')
                .where('action', '==', action)
                .orderBy('timestamp', 'desc')
                .limit(limit)
                .get();

            return snapshot.docs.map((doc) => doc.data() as AuditLog);
        } catch (error) {
            console.error(`Error getting logs for action ${action}:`, error);
            throw error;
        }
    }
}

export default new AuditService();
