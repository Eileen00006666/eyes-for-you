import * as admin from 'firebase-admin';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Initialize Firebase Admin SDK
 * 
 * This module initializes Firebase Admin SDK with appropriate credentials.
 * It supports two initialization methods:
 * 1. Service Account Key (from file or environment variables)
 * 2. Default Application Credentials
 */

let initialized = false;

export function initializeFirebase(): admin.app.App {
    if (initialized && admin.apps.length > 0) {
        return admin.app();
    }

    try {
        // Try to load from service account key file first
        const serviceAccountPath = path.resolve(
            process.env.SERVICE_ACCOUNT_KEY_PATH || './config/serviceAccountKey.json'
        );

        if (fs.existsSync(serviceAccountPath)) {
            const serviceAccount = JSON.parse(
                fs.readFileSync(serviceAccountPath, 'utf-8')
            );

            admin.initializeApp({
                credential: admin.credential.cert(serviceAccount),
                projectId: serviceAccount.project_id,
            });

            console.log('Firebase initialized with service account key');
        } else {
            // Fall back to environment variables or default credentials
            const projectId = process.env.FIREBASE_PROJECT_ID;
            const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');
            const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;

            if (projectId && privateKey && clientEmail) {
                admin.initializeApp({
                    credential: admin.credential.cert({
                        projectId,
                        privateKey,
                        clientEmail,
                    }),
                    projectId,
                });

                console.log('Firebase initialized with environment variables');
            } else {
                // Use default credentials (e.g., GOOGLE_APPLICATION_CREDENTIALS)
                admin.initializeApp({
                    projectId: process.env.FIREBASE_PROJECT_ID,
                });

                console.log('Firebase initialized with default credentials');
            }
        }

        initialized = true;
        return admin.app();
    } catch (error) {
        console.error('Failed to initialize Firebase:', error);
        throw new Error('Firebase initialization failed');
    }
}

/**
 * Get Firebase services
 */
export function getFirebaseApp(): admin.app.App {
    if (!initialized || admin.apps.length === 0) {
        return initializeFirebase();
    }
    return admin.app();
}

export function getAuth(): admin.auth.Auth {
    return getFirebaseApp().auth();
}

export function getFirestore(): admin.firestore.Firestore {
    return getFirebaseApp().firestore();
}

export function getDatabase(): admin.database.Database {
    return getFirebaseApp().database();
}

/**
 * Convenience function to get Firestore instance
 * Usage: db().collection('users')
 */
export const db = getFirestore;

/**
 * Convenience function to get Auth instance
 * Usage: auth().verifyIdToken(token)
 */
export const auth = getAuth;

/**
 * Export admin SDK for advanced usage
 */
export { admin };

export default initializeFirebase;
