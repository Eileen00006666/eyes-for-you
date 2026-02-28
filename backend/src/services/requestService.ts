import { getFirestore } from '../config/firebase';
import { firestore } from 'firebase-admin';
import { AppError } from '../utils/errorHandler';
import { analyzeEnvironment } from './aiService';
import {
    AssistanceRequest,
    EnvironmentAnalysis,
    GeoLocation,
} from '../types';
import { CreateRequestInput, UpdateRequestInput } from '../utils/schemas';

const FieldValue = firestore.FieldValue;

// ── Types ────────────────────────────────────────────────────────────

export interface RequestFilters {
    status?: string;
    createdBy?: string;
    assignedVolunteer?: string;
}

// ── CREATE ───────────────────────────────────────────────────────────

/**
 * Create a new assistance request.
 *
 * 1. Calls the AI service to produce environmentAnalysis
 * 2. Writes the Firestore document with server timestamp
 * 3. Returns the full document including the generated requestId
 */
export async function createRequest(
    uid: string,
    input: CreateRequestInput
): Promise<AssistanceRequest> {
    try {
        // 1. Run AI environment analysis (never throws — returns fallback)
        const analysis: EnvironmentAnalysis = await analyzeEnvironment({
            description: input.description,
            imageUrl: input.imageUrl,
            location: input.location,
        });

        // 2. Build Firestore document
        const docData: Record<string, any> = {
            createdBy: uid,
            assignedVolunteer: null,
            status: 'open',
            description: input.description,
            location: input.location,
            environmentAnalysis: {
                riskLevel: analysis.riskLevel,
                summary: analysis.summary,
                recommendation: analysis.recommendation,
            },
            createdAt: FieldValue.serverTimestamp(),
            closedAt: null,
        };

        // 3. Write to Firestore (auto-generated ID)
        const docRef = await getFirestore().collection('requests').add(docData);

        // 4. Read back to get the server-resolved timestamp
        const snap = await docRef.get();
        const data = snap.data()!;

        return {
            requestId: docRef.id,
            createdBy: data.createdBy,
            assignedVolunteer: data.assignedVolunteer ?? null,
            status: data.status,
            description: data.description,
            location: data.location as GeoLocation,
            environmentAnalysis: data.environmentAnalysis as EnvironmentAnalysis,
            createdAt: data.createdAt,
            closedAt: data.closedAt ?? null,
        };
    } catch (error) {
        if (error instanceof AppError) throw error;
        console.error('Error creating request:', error);
        throw new AppError('Failed to create request', 500, 'CREATE_REQUEST_ERROR');
    }
}

// ── READ (list) ──────────────────────────────────────────────────────

/**
 * Get requests with optional filters
 */
export async function getRequests(
    filters: RequestFilters = {}
): Promise<AssistanceRequest[]> {
    try {
        let query: FirebaseFirestore.Query = getFirestore().collection('requests');

        if (filters.status) {
            query = query.where('status', '==', filters.status);
        }
        if (filters.createdBy) {
            query = query.where('createdBy', '==', filters.createdBy);
        }
        if (filters.assignedVolunteer) {
            query = query.where('assignedVolunteer', '==', filters.assignedVolunteer);
        }

        query = query.orderBy('createdAt', 'desc');

        const snapshot = await query.get();

        return snapshot.docs.map((doc) => ({
            requestId: doc.id,
            ...(doc.data() as Omit<AssistanceRequest, 'requestId'>),
        }));
    } catch (error) {
        console.error('Error getting requests:', error);
        throw new AppError('Failed to retrieve requests', 500, 'GET_REQUESTS_ERROR');
    }
}

// ── READ (single) ────────────────────────────────────────────────────

/**
 * Get a specific request by ID
 */
export async function getRequestById(id: string): Promise<AssistanceRequest> {
    try {
        const doc = await getFirestore().collection('requests').doc(id).get();

        if (!doc.exists) {
            throw new AppError('Request not found', 404, 'REQUEST_NOT_FOUND');
        }

        return {
            requestId: doc.id,
            ...(doc.data() as Omit<AssistanceRequest, 'requestId'>),
        };
    } catch (error) {
        if (error instanceof AppError) throw error;
        console.error('Error getting request:', error);
        throw new AppError('Failed to retrieve request', 500, 'GET_REQUEST_ERROR');
    }
}

// ── UPDATE ───────────────────────────────────────────────────────────

/**
 * Update a request
 */
export async function updateRequest(
    id: string,
    updates: UpdateRequestInput
): Promise<AssistanceRequest> {
    try {
        await getFirestore().collection('requests').doc(id).update({
            ...updates,
        });

        return getRequestById(id);
    } catch (error) {
        if (error instanceof AppError) throw error;
        console.error('Error updating request:', error);
        throw new AppError('Failed to update request', 500, 'UPDATE_REQUEST_ERROR');
    }
}

// ── DELETE ───────────────────────────────────────────────────────────

/**
 * Delete a request
 */
export async function deleteRequest(id: string): Promise<void> {
    try {
        const doc = await getFirestore().collection('requests').doc(id).get();
        if (!doc.exists) {
            throw new AppError('Request not found', 404, 'REQUEST_NOT_FOUND');
        }
        await getFirestore().collection('requests').doc(id).delete();
    } catch (error) {
        if (error instanceof AppError) throw error;
        console.error('Error deleting request:', error);
        throw new AppError('Failed to delete request', 500, 'DELETE_REQUEST_ERROR');
    }
}

// ── ASSIGN VOLUNTEER ─────────────────────────────────────────────────

/**
 * Assign a volunteer to a request
 */
export async function assignVolunteer(
    requestId: string,
    volunteerId: string
): Promise<AssistanceRequest> {
    try {
        await getFirestore().collection('requests').doc(requestId).update({
            assignedVolunteer: volunteerId,
            status: 'matched',
        });

        return getRequestById(requestId);
    } catch (error) {
        console.error('Error assigning volunteer:', error);
        throw new AppError('Failed to assign volunteer', 500, 'ASSIGN_VOLUNTEER_ERROR');
    }
}

// ── ACCEPT REQUEST (Transactional) ───────────────────────────────────

/**
 * Accept a request as a volunteer — uses a Firestore **transaction** to
 * prevent race conditions when multiple volunteers try to accept the
 * same request simultaneously.
 *
 * Inside the transaction:
 *   1. Fetch the request document
 *   2. If status !== "open" → abort (already taken or closed)
 *   3. Update request: status = "matched", assignedVolunteer = volunteerId
 *   4. Update volunteer's user document: activeRequestId = requestId
 *
 * Returns the updated AssistanceRequest.
 */
export async function acceptRequest(
    requestId: string,
    volunteerId: string
): Promise<AssistanceRequest> {
    const db = getFirestore();
    const requestRef = db.collection('requests').doc(requestId);
    const volunteerRef = db.collection('users').doc(volunteerId);

    try {
        await db.runTransaction(async (transaction) => {
            // 1. Read the request inside the transaction
            const requestSnap = await transaction.get(requestRef);

            if (!requestSnap.exists) {
                throw new AppError('Request not found', 404, 'REQUEST_NOT_FOUND');
            }

            const requestData = requestSnap.data()!;

            // 2. Guard: only "open" requests can be accepted
            if (requestData.status !== 'open') {
                throw new AppError(
                    `Request cannot be accepted — current status is "${requestData.status}"`,
                    409,
                    'REQUEST_NOT_OPEN'
                );
            }

            // (Optional) Verify the volunteer document exists
            const volunteerSnap = await transaction.get(volunteerRef);
            if (!volunteerSnap.exists) {
                throw new AppError('Volunteer profile not found', 404, 'VOLUNTEER_NOT_FOUND');
            }

            // 3. Update the request → matched
            transaction.update(requestRef, {
                status: 'matched',
                assignedVolunteer: volunteerId,
            });

            // 4. Update the volunteer's user document → track active request
            transaction.update(volunteerRef, {
                activeRequestId: requestId,
            });
        });

        // Return the freshly updated request
        return getRequestById(requestId);
    } catch (error) {
        if (error instanceof AppError) throw error;
        console.error('Error accepting request (transaction):', error);
        throw new AppError('Failed to accept request', 500, 'ACCEPT_REQUEST_ERROR');
    }
}

// ── CLOSE REQUEST (Transactional) ────────────────────────────────────

/**
 * Close a matched request — uses a Firestore **transaction**.
 *
 * Verifications:
 *   1. Request exists
 *   2. Status is "matched"
 *   3. Caller is the assignedVolunteer OR the request creator
 *
 * Updates (atomic):
 *   - request:   status → "closed", closedAt → server timestamp
 *   - volunteer:  activeRequestId → null
 */
export async function closeRequest(
    requestId: string,
    callerUid: string
): Promise<AssistanceRequest> {
    const db = getFirestore();
    const requestRef = db.collection('requests').doc(requestId);

    try {
        await db.runTransaction(async (transaction) => {
            // 1. Read the request
            const requestSnap = await transaction.get(requestRef);

            if (!requestSnap.exists) {
                throw new AppError('Request not found', 404, 'REQUEST_NOT_FOUND');
            }

            const data = requestSnap.data()!;

            // 2. Guard: only "matched" requests can be closed
            if (data.status !== 'matched') {
                throw new AppError(
                    `Request cannot be closed — current status is "${data.status}"`,
                    409,
                    'REQUEST_NOT_MATCHED'
                );
            }

            // 3. Guard: caller must be the assigned volunteer OR the creator
            const isVolunteer = data.assignedVolunteer === callerUid;
            const isCreator = data.createdBy === callerUid;

            if (!isVolunteer && !isCreator) {
                throw new AppError(
                    'Only the assigned volunteer or the request creator can close this request',
                    403,
                    'NOT_AUTHORIZED_TO_CLOSE'
                );
            }

            // 4. Close the request
            transaction.update(requestRef, {
                status: 'closed',
                closedAt: FieldValue.serverTimestamp(),
            });

            // 5. Clear the volunteer's activeRequestId (if a volunteer is assigned)
            if (data.assignedVolunteer) {
                const volunteerRef = db.collection('users').doc(data.assignedVolunteer);
                transaction.update(volunteerRef, {
                    activeRequestId: null,
                });
            }
        });

        return getRequestById(requestId);
    } catch (error) {
        if (error instanceof AppError) throw error;
        console.error('Error closing request (transaction):', error);
        throw new AppError('Failed to close request', 500, 'CLOSE_REQUEST_ERROR');
    }
}
