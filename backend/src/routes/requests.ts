import { Router, Request, Response, NextFunction } from 'express';
import { verifyAuth, AuthenticatedRequest } from '../middleware/auth';
import { requireRole } from '../middleware/role';
import * as requestService from '../services/requestService';
import * as messageService from '../services/messageService';
import { createRequestSchema, updateRequestSchema, sendMessageSchema } from '../utils/schemas';
import { AppError } from '../utils/errorHandler';

const router = Router();

// ── POST /api/requests — Create a new assistance request ─────────────

router.post(
    '/',
    verifyAuth,
    requireRole('citizen', 'admin'),
    async (req: Request, res: Response, next: NextFunction) => {
        try {
            const authReq = req as AuthenticatedRequest;
            const uid = authReq.user!.uid;

            // Validate input with Zod
            const parsed = createRequestSchema.safeParse(req.body);
            if (!parsed.success) {
                const messages = parsed.error.issues
                    .map((e) => `${String(e.path.join('.'))}: ${e.message}`)
                    .join('; ');
                throw new AppError(`Validation failed — ${messages}`, 400, 'VALIDATION_ERROR');
            }

            // Create request (AI analysis + Firestore write)
            const request = await requestService.createRequest(uid, parsed.data);

            res.status(201).json({
                success: true,
                data: request,
                timestamp: new Date().toISOString(),
            });
        } catch (error) {
            next(error);
        }
    }
);

// ── GET /api/requests — List requests (with optional filters) ────────

router.get(
    '/',
    verifyAuth,
    async (req: Request, res: Response, next: NextFunction) => {
        try {
            const { status, createdBy, assignedVolunteer } = req.query;
            const requests = await requestService.getRequests({
                status: status as string,
                createdBy: createdBy as string,
                assignedVolunteer: assignedVolunteer as string,
            });

            res.json({
                success: true,
                data: requests,
                count: requests.length,
                timestamp: new Date().toISOString(),
            });
        } catch (error) {
            next(error);
        }
    }
);

// ── GET /api/requests/:id — Get a single request ────────────────────

router.get(
    '/:id',
    verifyAuth,
    async (req: Request, res: Response, next: NextFunction) => {
        try {
            const request = await requestService.getRequestById(req.params.id);
            res.json({ success: true, data: request });
        } catch (error) {
            next(error);
        }
    }
);

// ── PATCH /api/requests/:id — Update a request ──────────────────────

router.patch(
    '/:id',
    verifyAuth,
    async (req: Request, res: Response, next: NextFunction) => {
        try {
            const parsed = updateRequestSchema.safeParse(req.body);
            if (!parsed.success) {
                const messages = parsed.error.issues
                    .map((e) => `${String(e.path.join('.'))}: ${e.message}`)
                    .join('; ');
                throw new AppError(`Validation failed — ${messages}`, 400, 'VALIDATION_ERROR');
            }

            const request = await requestService.updateRequest(req.params.id, parsed.data);
            res.json({ success: true, data: request });
        } catch (error) {
            next(error);
        }
    }
);

// ── DELETE /api/requests/:id — Delete a request ─────────────────────

router.delete(
    '/:id',
    verifyAuth,
    requireRole('citizen', 'admin'),
    async (req: Request, res: Response, next: NextFunction) => {
        try {
            await requestService.deleteRequest(req.params.id);
            res.status(204).send();
        } catch (error) {
            next(error);
        }
    }
);

// ── POST /api/requests/:id/accept — Volunteer accepts a request ─────

router.post(
    '/:id/accept',
    verifyAuth,
    requireRole('volunteer', 'admin'),
    async (req: Request, res: Response, next: NextFunction) => {
        try {
            const authReq = req as AuthenticatedRequest;
            const volunteerId = authReq.user!.uid;
            const requestId = req.params.id;

            const request = await requestService.acceptRequest(requestId, volunteerId);

            res.json({
                success: true,
                data: request,
                timestamp: new Date().toISOString(),
            });
        } catch (error) {
            next(error);
        }
    }
);

// ── POST /api/requests/:id/close — Close a matched request ──────────

router.post(
    '/:id/close',
    verifyAuth,
    requireRole('citizen', 'volunteer', 'admin'),
    async (req: Request, res: Response, next: NextFunction) => {
        try {
            const authReq = req as AuthenticatedRequest;
            const callerUid = authReq.user!.uid;
            const requestId = req.params.id;

            const request = await requestService.closeRequest(requestId, callerUid);

            res.json({
                success: true,
                data: request,
                timestamp: new Date().toISOString(),
            });
        } catch (error) {
            next(error);
        }
    }
);

// ── POST /api/requests/:id/messages — Send a message ─────────────────

router.post(
    '/:id/messages',
    verifyAuth,
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
        try {
            const senderId = req.user?.uid;
            if (!senderId) {
                throw new AppError('Authentication required', 401);
            }

            const input = sendMessageSchema.parse(req.body);
            const requestId = req.params.id;

            const message = await messageService.sendMessage(
                requestId,
                senderId,
                input,
            );

            res.status(201).json({
                success: true,
                data: message,
                timestamp: new Date().toISOString(),
            });
        } catch (error) {
            next(error);
        }
    }
);

// ── GET /api/requests/:id/messages — Retrieve messages ───────────────

router.get(
    '/:id/messages',
    verifyAuth,
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
        try {
            const callerId = req.user?.uid;
            if (!callerId) {
                throw new AppError('Authentication required', 401);
            }

            const requestId = req.params.id;
            const limit = req.query.limit
                ? parseInt(req.query.limit as string, 10)
                : 50;

            const messages = await messageService.getMessages(
                requestId,
                callerId,
                limit,
            );

            res.json({
                success: true,
                data: messages,
                count: messages.length,
                timestamp: new Date().toISOString(),
            });
        } catch (error) {
            next(error);
        }
    }
);

export default router;
