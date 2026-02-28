/**
 * index.test.ts
 * ─────────────
 * Smoke tests for the Express app (health endpoint & 404 handler).
 *
 * We mock Firebase so no real credentials are needed.
 */

// Mock Firebase before importing app
jest.mock('./config/firebase', () => ({
    initializeFirebase: jest.fn(),
    getFirestore: jest.fn(() => ({})),
    getAuth: jest.fn(() => ({})),
    db: jest.fn(() => ({})),
    auth: jest.fn(() => ({})),
    admin: {},
}));

import http from 'http';
import app from './index';

/** Tiny helper to make an HTTP request against the Express app */
function request(
    method: string,
    path: string,
): Promise<{ status: number; body: any }> {
    return new Promise((resolve, reject) => {
        const server = app.listen(0, () => {
            const addr = server.address() as { port: number };
            const req = http.request(
                { hostname: '127.0.0.1', port: addr.port, path, method },
                (res) => {
                    let data = '';
                    res.on('data', (chunk) => (data += chunk));
                    res.on('end', () => {
                        server.close();
                        try {
                            resolve({ status: res.statusCode!, body: JSON.parse(data) });
                        } catch {
                            resolve({ status: res.statusCode!, body: data });
                        }
                    });
                },
            );
            req.on('error', (err) => { server.close(); reject(err); });
            req.end();
        });
    });
}

describe('API Health Check', () => {
    it('GET /health should return 200 with status ok', async () => {
        const res = await request('GET', '/health');
        expect(res.status).toBe(200);
        expect(res.body).toHaveProperty('status', 'ok');
    });
});

describe('404 Handler', () => {
    it('should return unified error format for unknown routes', async () => {
        const res = await request('GET', '/api/nonexistent');
        expect(res.status).toBe(404);
        expect(res.body.success).toBe(false);
        expect(res.body.error).toHaveProperty('code', 'ROUTE_NOT_FOUND');
        expect(res.body.error).toHaveProperty('message');
    });
});
