import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

// Initialize Firebase
if (admin.apps.length === 0) {
    admin.initializeApp();
}

// Create Express app for Cloud Functions
const app = express();

// Middleware
app.use(cors({ origin: true }));
app.use(express.json());

// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

/**
 * Firestore Trigger: Create user document when new user is created
 * This function creates a user document in Firestore when a new user is created in Firebase Auth
 */
export const onUserCreate = functions.auth.user().onCreate(async (user) => {
    const db = admin.firestore();

    try {
        await db.collection('users').doc(user.uid).set({
            uid: user.uid,
            email: user.email,
            displayName: user.displayName || '',
            photoURL: user.photoURL || null,
            role: 'user',
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
            metadata: {
                creationMethod: 'auth-trigger',
                lastSignInTime: user.metadata?.lastSignInTime,
            },
        });

        console.log(`User document created for UID: ${user.uid}`);
    } catch (error) {
        console.error(`Error creating user document for ${user.uid}:`, error);
        throw error;
    }
});

/**
 * Firestore Trigger: Delete user document when user is deleted
 */
export const onUserDelete = functions.auth.user().onDelete(async (user) => {
    const db = admin.firestore();

    try {
        await db.collection('users').doc(user.uid).delete();
        console.log(`User document deleted for UID: ${user.uid}`);
    } catch (error) {
        console.error(`Error deleting user document for ${user.uid}:`, error);
        throw error;
    }
});

/**
 * HTTP Trigger: Send notification when user profile is updated
 */
export const onUserUpdate = functions.https.onRequest(app);

/**
 * Scheduled Function: Clean up inactive users (runs daily)
 */
export const cleanupInactiveUsers = functions.pubsub
    .schedule('0 2 * * *') // 2 AM UTC daily
    .timeZone('UTC')
    .onRun(async (context) => {
        const db = admin.firestore();
        const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

        try {
            const snapshot = await db
                .collection('users')
                .where('updatedAt', '<', thirtyDaysAgo)
                .limit(100)
                .get();

            console.log(`Found ${snapshot.size} inactive users`);

            const batch = db.batch();
            snapshot.docs.forEach((doc) => {
                batch.update(doc.ref, {
                    status: 'inactive',
                    inactivityMarkedAt: admin.firestore.FieldValue.serverTimestamp(),
                });
            });

            await batch.commit();
            console.log(`Marked ${snapshot.size} users as inactive`);
        } catch (error) {
            console.error('Error cleaning up inactive users:', error);
            throw error;
        }
    });

/**
 * Database Trigger: Log user actions
 */
export const logUserAction = functions.firestore
    .document('users/{uid}')
    .onWrite(async (change, context) => {
        const { uid } = context.params;
        const newData = change.after.data();
        const previousData = change.before.data();

        try {
            await admin.firestore().collection('audit_logs').add({
                uid,
                action: 'user_update',
                previousData: previousData || null,
                newData: newData || null,
                timestamp: admin.firestore.FieldValue.serverTimestamp(),
            });

            console.log(`Logged action for user: ${uid}`);
        } catch (error) {
            console.error(`Error logging action for ${uid}:`, error);
            throw error;
        }
    });

// ─────────────────────────────────────────────────────────────────────
// PHASE 7 — Analytics: Track assistance-request status changes
// ─────────────────────────────────────────────────────────────────────

/**
 * Helper: returns today's date key as "YYYYMMDD".
 */
function todayKey(): string {
    const now = new Date();
    const yyyy = now.getUTCFullYear();
    const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(now.getUTCDate()).padStart(2, '0');
    return `${yyyy}${mm}${dd}`;
}

/**
 * Firestore Trigger: Listen to assistance-request status changes.
 *
 * Fires on every write to `assistanceRequests/{requestId}`.
 *
 * On **create** (new request):
 *   - Increments `totalRequests`
 *   - If `environmentAnalysis.riskLevel === 'high'` → increments `highRiskReports`
 *
 * On **update** (status change):
 *   - open  → matched  → increments `matchedRequests`
 *   - matched → closed → increments `closedRequests`
 *   - If the new data now has a high-risk analysis that wasn't present before
 *     → increments `highRiskReports`
 */
export const onRequestStatusChange = functions.firestore
    .document('assistanceRequests/{requestId}')
    .onWrite(async (change, context) => {
        const db = admin.firestore();
        const dateKey = todayKey();
        const analyticsRef = db.collection('analytics').doc(`daily_${dateKey}`);

        const before = change.before.exists ? change.before.data() : null;
        const after = change.after.exists ? change.after.data() : null;

        // If the document was deleted we don't track anything
        if (!after) {
            console.log(`Request ${context.params.requestId} deleted — no analytics update.`);
            return;
        }

        try {
            await db.runTransaction(async (tx) => {
                const snap = await tx.get(analyticsRef);

                // Seed the document if it doesn't exist yet
                const current = snap.exists
                    ? snap.data()!
                    : {
                        date: dateKey,
                        totalRequests: 0,
                        matchedRequests: 0,
                        closedRequests: 0,
                        highRiskReports: 0,
                    };

                let totalRequests = current.totalRequests as number;
                let matchedRequests = current.matchedRequests as number;
                let closedRequests = current.closedRequests as number;
                let highRiskReports = current.highRiskReports as number;

                const isCreate = !before;                       // Document just created
                const oldStatus = before?.status as string | undefined;
                const newStatus = after.status as string;

                // ── New request created ───────────────────────
                if (isCreate) {
                    totalRequests += 1;
                    console.log(`[analytics] New request ${context.params.requestId} → totalRequests=${totalRequests}`);
                }

                // ── Status transitions ───────────────────────
                if (oldStatus !== newStatus) {
                    if (newStatus === 'matched') {
                        matchedRequests += 1;
                        console.log(`[analytics] Request ${context.params.requestId} matched → matchedRequests=${matchedRequests}`);
                    }
                    if (newStatus === 'closed') {
                        closedRequests += 1;
                        console.log(`[analytics] Request ${context.params.requestId} closed → closedRequests=${closedRequests}`);
                    }
                }

                // ── High-risk detection ──────────────────────
                const newRisk = after.environmentAnalysis?.riskLevel as string | undefined;
                const oldRisk = before?.environmentAnalysis?.riskLevel as string | undefined;

                if (newRisk === 'high' && oldRisk !== 'high') {
                    highRiskReports += 1;
                    console.log(`[analytics] Request ${context.params.requestId} high-risk → highRiskReports=${highRiskReports}`);
                }

                // ── Write back ───────────────────────────────
                tx.set(analyticsRef, {
                    date: dateKey,
                    totalRequests,
                    matchedRequests,
                    closedRequests,
                    highRiskReports,
                    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
                }, { merge: true });
            });

            console.log(`[analytics] Updated analytics/daily_${dateKey} for request ${context.params.requestId}`);
        } catch (error) {
            console.error(`[analytics] Error updating analytics for ${context.params.requestId}:`, error);
            throw error;
        }
    });
