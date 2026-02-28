/**
 * requestService.test.ts
 * ──────────────────────
 * Phase 10 — Unit tests for the request lifecycle:
 *
 *   1. Create request
 *   2. Accept request (volunteer)
 *   3. Reject double-accept
 *   4. Close request
 *   5. Unauthorized access (close by non-participant)
 *
 * All Firestore & AI interactions are mocked — no emulators needed.
 */

/* eslint-disable @typescript-eslint/no-explicit-any */

// ── Mock firebase-admin/firestore FieldValue before any import ──────

jest.mock('firebase-admin', () => {
    const actualAdmin = jest.requireActual('firebase-admin');
    return {
        ...actualAdmin,
        firestore: {
            ...actualAdmin.firestore,
            FieldValue: {
                serverTimestamp: jest.fn(() => 'SERVER_TIMESTAMP'),
            },
        },
    };
});

// ── Mock getFirestore from config/firebase ──────────────────────────

// In-memory Firestore store keyed by "collection/docId"
const store: Record<string, Record<string, any>> = {};

function storeKey(collection: string, docId: string) {
    return `${collection}/${docId}`;
}

function makeDocSnap(collection: string, docId: string) {
    const key = storeKey(collection, docId);
    const docData = store[key] ?? null;
    return {
        exists: docData !== null,
        id: docId,
        data: () => (docData ? { ...docData } : undefined),
        ref: { id: docId, path: `${collection}/${docId}` },
    };
}

// Builds a mock Firestore doc reference
function makeDocRef(collection: string, docId: string) {
    const _path = storeKey(collection, docId);    // e.g. "requests/req_1"
    const ref: any = {
        id: docId,
        path: _path,                             // <-- used by transaction mock
        get: jest.fn(async () => makeDocSnap(collection, docId)),
        set: jest.fn(async (data: Record<string, any>, opts?: any) => {
            if (opts?.merge) {
                store[_path] = { ...(store[_path] || {}), ...data };
            } else {
                store[_path] = { ...data };
            }
        }),
        update: jest.fn(async (data: Record<string, any>) => {
            if (!store[_path]) throw new Error(`Document ${_path} does not exist`);
            store[_path] = { ...store[_path], ...data };
        }),
        delete: jest.fn(async () => {
            delete store[_path];
        }),
        collection: jest.fn((subCol: string) => makeCollectionRef(`${collection}/${docId}/${subCol}`)),
    };
    return ref;
}

let autoIdCounter = 0;

function makeCollectionRef(collectionPath: string) {
    const ref: any = {
        doc: jest.fn((id?: string) => {
            const docId = id || `auto_${++autoIdCounter}`;
            return makeDocRef(collectionPath, docId);
        }),
        add: jest.fn(async (data: Record<string, any>) => {
            const docId = `auto_${++autoIdCounter}`;
            const key = storeKey(collectionPath, docId);
            store[key] = { ...data };
            return makeDocRef(collectionPath, docId);
        }),
        where: jest.fn(() => ref),
        orderBy: jest.fn(() => ref),
        limit: jest.fn(() => ref),
        get: jest.fn(async () => {
            // Return all docs in this collection
            const prefix = `${collectionPath}/`;
            const docs = Object.entries(store)
                .filter(([k]) => k.startsWith(prefix))
                .map(([k, v]) => {
                    const docId = k.slice(prefix.length);
                    return {
                        id: docId,
                        exists: true,
                        data: () => ({ ...v }),
                        ref: { id: docId },
                    };
                });
            return { docs, size: docs.length, empty: docs.length === 0 };
        }),
    };
    return ref;
}

// Mock transaction: executes the callback with a transaction object
// that reads/writes directly to the in-memory store via docRef.path
function makeMockTransaction() {
    return {
        get: jest.fn(async (docRef: any) => docRef.get()),
        update: jest.fn((docRef: any, data: Record<string, any>) => {
            const p = docRef.path; // e.g. "requests/req_1"
            if (p && store[p]) {
                store[p] = { ...store[p], ...data };
            }
        }),
        set: jest.fn((docRef: any, data: Record<string, any>) => {
            const p = docRef.path;
            if (p) store[p] = { ...data };
        }),
    };
}

const mockFirestore: any = {
    collection: jest.fn((name: string) => makeCollectionRef(name)),
    runTransaction: jest.fn(async (updateFn: (tx: any) => Promise<void>) => {
        const tx = makeMockTransaction();
        await updateFn(tx);
    }),
};

jest.mock('../config/firebase', () => ({
    getFirestore: jest.fn(() => mockFirestore),
    db: jest.fn(() => mockFirestore),
    getAuth: jest.fn(),
    auth: jest.fn(),
    admin: {},
    initializeFirebase: jest.fn(),
}));

// ── Mock AI service ─────────────────────────────────────────────────

jest.mock('./aiService', () => ({
    analyzeEnvironment: jest.fn(async () => ({
        riskLevel: 'low',
        summary: 'Test environment appears safe.',
        recommendation: 'Proceed normally.',
    })),
}));

// ── Now import the service under test ───────────────────────────────

import {
    createRequest,
    getRequestById,
    getRequests,
    acceptRequest,
    closeRequest,
    deleteRequest,
} from './requestService';
import { AppError } from '../utils/errorHandler';
import { analyzeEnvironment } from './aiService';

// ── Helpers ─────────────────────────────────────────────────────────

function clearStore() {
    for (const key of Object.keys(store)) delete store[key];
    autoIdCounter = 0;
}

/** Seed an assistance request directly in the in-memory store */
function seedRequest(
    id: string,
    overrides: Partial<Record<string, any>> = {},
) {
    store[`requests/${id}`] = {
        createdBy: 'citizen_1',
        assignedVolunteer: null,
        status: 'open',
        description: 'Need help crossing the street',
        location: { lat: 30.0, lng: 31.0 },
        environmentAnalysis: {
            riskLevel: 'low',
            summary: 'Safe area',
            recommendation: 'Proceed.',
        },
        createdAt: 'SERVER_TIMESTAMP',
        closedAt: null,
        ...overrides,
    };
}

/** Seed a volunteer user document */
function seedVolunteer(id: string, overrides: Partial<Record<string, any>> = {}) {
    store[`users/${id}`] = {
        uid: id,
        name: 'Volunteer',
        email: 'vol@test.com',
        role: 'volunteer',
        activeRequestId: null,
        createdAt: 'SERVER_TIMESTAMP',
        ...overrides,
    };
}

// ─────────────────────────────────────────────────────────────────────
// TEST SUITES
// ─────────────────────────────────────────────────────────────────────

beforeEach(() => {
    clearStore();
    jest.clearAllMocks();
});

// ── 1. Create request ────────────────────────────────────────────────

describe('createRequest', () => {
    it('should create a new assistance request and call AI analysis', async () => {
        const input = {
            description: 'Busy intersection, need help crossing',
            location: { lat: 30.0444, lng: 31.2357 },
        };

        const result = await createRequest('citizen_1', input);

        // Verify shape
        expect(result).toHaveProperty('requestId');
        expect(result.createdBy).toBe('citizen_1');
        expect(result.status).toBe('open');
        expect(result.description).toBe(input.description);
        expect(result.location).toEqual(input.location);
        expect(result.assignedVolunteer).toBeNull();

        // AI service should have been called
        expect(analyzeEnvironment).toHaveBeenCalledTimes(1);
        expect(analyzeEnvironment).toHaveBeenCalledWith(
            expect.objectContaining({ description: input.description }),
        );

        // Environment analysis should be attached
        expect(result.environmentAnalysis).toBeDefined();
        expect(result.environmentAnalysis!.riskLevel).toBe('low');
    });

    it('should store the request in Firestore', async () => {
        await createRequest('citizen_1', {
            description: 'Help needed',
            location: { lat: 0, lng: 0 },
        });

        // The mock collection.add should have been called
        expect(mockFirestore.collection).toHaveBeenCalledWith('requests');
    });
});

// ── 2. Accept request ────────────────────────────────────────────────

describe('acceptRequest', () => {
    it('should transition an open request to matched and assign the volunteer', async () => {
        seedRequest('req_1');
        seedVolunteer('vol_1');

        const result = await acceptRequest('req_1', 'vol_1');

        expect(result).toBeDefined();
        expect(result.requestId).toBe('req_1');
        // After accept the store should be updated
        expect(store['requests/req_1'].status).toBe('matched');
        expect(store['requests/req_1'].assignedVolunteer).toBe('vol_1');
        expect(store['users/vol_1'].activeRequestId).toBe('req_1');
    });
});

// ── 3. Reject double-accept ─────────────────────────────────────────

describe('acceptRequest — double accept', () => {
    it('should reject a second volunteer trying to accept an already-matched request', async () => {
        seedRequest('req_2', { status: 'matched', assignedVolunteer: 'vol_1' });
        seedVolunteer('vol_2');

        await expect(acceptRequest('req_2', 'vol_2')).rejects.toThrow(AppError);
        await expect(acceptRequest('req_2', 'vol_2')).rejects.toMatchObject({
            statusCode: 409,
            code: 'REQUEST_NOT_OPEN',
        });
    });

    it('should reject accepting a closed request', async () => {
        seedRequest('req_3', { status: 'closed' });
        seedVolunteer('vol_1');

        await expect(acceptRequest('req_3', 'vol_1')).rejects.toThrow(AppError);
        await expect(acceptRequest('req_3', 'vol_1')).rejects.toMatchObject({
            statusCode: 409,
            code: 'REQUEST_NOT_OPEN',
        });
    });
});

// ── 4. Close request ─────────────────────────────────────────────────

describe('closeRequest', () => {
    it('should close a matched request when called by the assigned volunteer', async () => {
        seedRequest('req_4', { status: 'matched', assignedVolunteer: 'vol_1', createdBy: 'citizen_1' });
        seedVolunteer('vol_1', { activeRequestId: 'req_4' });

        const result = await closeRequest('req_4', 'vol_1');

        expect(result).toBeDefined();
        expect(store['requests/req_4'].status).toBe('closed');
        expect(store['requests/req_4'].closedAt).toBe('SERVER_TIMESTAMP');
        expect(store['users/vol_1'].activeRequestId).toBeNull();
    });

    it('should close a matched request when called by the request creator', async () => {
        seedRequest('req_5', { status: 'matched', assignedVolunteer: 'vol_1', createdBy: 'citizen_1' });
        seedVolunteer('vol_1', { activeRequestId: 'req_5' });

        const result = await closeRequest('req_5', 'citizen_1');

        expect(result).toBeDefined();
        expect(store['requests/req_5'].status).toBe('closed');
    });

    it('should reject closing an open (not yet matched) request', async () => {
        seedRequest('req_6', { status: 'open' });

        await expect(closeRequest('req_6', 'citizen_1')).rejects.toThrow(AppError);
        await expect(closeRequest('req_6', 'citizen_1')).rejects.toMatchObject({
            statusCode: 409,
            code: 'REQUEST_NOT_MATCHED',
        });
    });
});

// ── 5. Unauthorized access ───────────────────────────────────────────

describe('closeRequest — unauthorized', () => {
    it('should reject closing when the caller is neither the volunteer nor the creator', async () => {
        seedRequest('req_7', {
            status: 'matched',
            assignedVolunteer: 'vol_1',
            createdBy: 'citizen_1',
        });

        await expect(closeRequest('req_7', 'random_user')).rejects.toThrow(AppError);
        await expect(closeRequest('req_7', 'random_user')).rejects.toMatchObject({
            statusCode: 403,
            code: 'NOT_AUTHORIZED_TO_CLOSE',
        });
    });
});

// ── 6. getRequestById — not found ────────────────────────────────────

describe('getRequestById', () => {
    it('should throw REQUEST_NOT_FOUND for a missing request', async () => {
        await expect(getRequestById('nonexistent')).rejects.toThrow(AppError);
        await expect(getRequestById('nonexistent')).rejects.toMatchObject({
            statusCode: 404,
            code: 'REQUEST_NOT_FOUND',
        });
    });

    it('should return a request that exists', async () => {
        seedRequest('req_8');

        const result = await getRequestById('req_8');

        expect(result.requestId).toBe('req_8');
        expect(result.description).toBe('Need help crossing the street');
    });
});

// ── 7. deleteRequest ─────────────────────────────────────────────────

describe('deleteRequest', () => {
    it('should delete an existing request', async () => {
        seedRequest('req_9');

        await deleteRequest('req_9');

        expect(store['requests/req_9']).toBeUndefined();
    });

    it('should throw REQUEST_NOT_FOUND when deleting a missing request', async () => {
        await expect(deleteRequest('nonexistent')).rejects.toThrow(AppError);
        await expect(deleteRequest('nonexistent')).rejects.toMatchObject({
            statusCode: 404,
            code: 'REQUEST_NOT_FOUND',
        });
    });
});
