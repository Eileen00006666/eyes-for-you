import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { verifyAuth, AuthenticatedRequest } from '../middleware/auth';
import { requireRole } from '../middleware/role';
import { calculateRoute } from '../services/routingService';
import { AppError } from '../utils/errorHandler';

const router = Router();

// ── Zod schema for POST /api/route ───────────────────────────────────

const locationSchema = z.object({
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
});

const routeRequestSchema = z.object({
    volunteerLocation: locationSchema,
    requestLocation: locationSchema,
});

// ── POST /api/route — Get directions from volunteer to request ─────

router.post(
    '/',
    verifyAuth,
    requireRole('volunteer', 'citizen', 'admin'),
    async (req: Request, res: Response, next: NextFunction) => {
        try {
            // Validate input
            const parsed = routeRequestSchema.safeParse(req.body);
            if (!parsed.success) {
                const messages = parsed.error.issues
                    .map((e) => `${String(e.path.join('.'))}: ${e.message}`)
                    .join('; ');
                throw new AppError(`Validation failed — ${messages}`, 400, 'VALIDATION_ERROR');
            }

            const route = await calculateRoute(parsed.data);

            res.json({
                success: true,
                data: route,
                timestamp: new Date().toISOString(),
            });
        } catch (error) {
            next(error);
        }
    }
);

export default router;
