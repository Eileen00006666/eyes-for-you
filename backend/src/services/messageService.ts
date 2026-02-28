/**
 * messageService.ts
 * ─────────────────
 * Handles sending and retrieving messages for an assistance request.
 * Messages are stored in: messages/{requestId}/items/{messageId}
 */

import { db } from '../config/firebase';
import { FieldValue } from 'firebase-admin/firestore';
import { Message } from '../types';
import { SendMessageInput } from '../utils/schemas';
import { AppError } from '../utils/errorHandler';

// ── Collection helpers ───────────────────────────────────────────────

function messagesCollection(requestId: string) {
    return db().collection('messages').doc(requestId).collection('items');
}

// ── Send a message ──────────────────────────────────────────────────

/**
 * Sends a message within a matched assistance request.
 *
 * Validates that:
 *  1. The request exists and is in "matched" status.
 *  2. The caller is either the request creator or the assigned volunteer.
 *
 * @returns The created Message document (with server-assigned timestamp).
 */
export async function sendMessage(
    requestId: string,
    senderId: string,
    input: SendMessageInput,
): Promise<Message> {
    // 1) Verify the assistance request exists and is matched
    const requestRef = db().collection('assistanceRequests').doc(requestId);
    const requestSnap = await requestRef.get();

    if (!requestSnap.exists) {
        throw new AppError('Assistance request not found', 404);
    }

    const requestData = requestSnap.data()!;

    if (requestData.status !== 'matched') {
        throw new AppError(
            'Messages can only be sent for matched requests',
            400,
        );
    }

    // 2) Only the request creator or assigned volunteer may send messages
    const isCreator = requestData.createdBy === senderId;
    const isVolunteer = requestData.assignedVolunteer === senderId;

    if (!isCreator && !isVolunteer) {
        throw new AppError(
            'Only the request creator or assigned volunteer can send messages',
            403,
        );
    }

    // 3) Create the message document
    const colRef = messagesCollection(requestId);
    const docRef = colRef.doc(); // auto-generated ID

    const message: Record<string, unknown> = {
        messageId: docRef.id,
        senderId,
        text: input.text,
        type: input.type ?? 'text',
        timestamp: FieldValue.serverTimestamp(),
    };

    await docRef.set(message);

    // 4) Read back so we return the server-resolved timestamp
    const saved = await docRef.get();
    return { ...(saved.data() as Message), messageId: docRef.id };
}

// ── Get messages for a request ──────────────────────────────────────

/**
 * Retrieves all messages for a request, ordered by timestamp ascending.
 *
 * Validates that the caller is the creator or assigned volunteer.
 */
export async function getMessages(
    requestId: string,
    callerId: string,
    limit = 50,
): Promise<Message[]> {
    // 1) Verify request & access
    const requestRef = db().collection('assistanceRequests').doc(requestId);
    const requestSnap = await requestRef.get();

    if (!requestSnap.exists) {
        throw new AppError('Assistance request not found', 404);
    }

    const requestData = requestSnap.data()!;
    const isCreator = requestData.createdBy === callerId;
    const isVolunteer = requestData.assignedVolunteer === callerId;

    if (!isCreator && !isVolunteer) {
        throw new AppError(
            'Only the request creator or assigned volunteer can view messages',
            403,
        );
    }

    // 2) Query messages
    const snapshot = await messagesCollection(requestId)
        .orderBy('timestamp', 'asc')
        .limit(limit)
        .get();

    return snapshot.docs.map((doc: FirebaseFirestore.QueryDocumentSnapshot) => doc.data() as Message);
}
