import { Router, Request, Response, NextFunction } from 'express';
import { authenticate } from '../middleware/auth';
import { checkRole } from '../middleware/role';
import * as aiService from '../services/aiService';
import { AppError } from '../utils/errorHandler';

const router = Router();

/**
 * POST /api/analyze/image
 * Analyze an image using AI
 */
router.post(
    '/image',
    authenticate,
    checkRole(['volunteer']),
    async (req: Request, res: Response, next: NextFunction) => {
        try {
            const { imageUrl, requestId } = req.body;

            if (!imageUrl) {
                throw new AppError('imageUrl is required', 400, 'VALIDATION_ERROR');
            }

            const analysis = await aiService.analyzeImage(imageUrl, requestId);
            res.json({ success: true, data: analysis });
        } catch (error) {
            next(error);
        }
    }
);

/**
 * POST /api/analyze/scene
 * Analyze a scene/environment
 */
router.post(
    '/scene',
    authenticate,
    checkRole(['volunteer']),
    async (req: Request, res: Response, next: NextFunction) => {
        try {
            const { imageUrl, context } = req.body;

            if (!imageUrl) {
                throw new AppError('imageUrl is required', 400, 'VALIDATION_ERROR');
            }

            const analysis = await aiService.analyzeScene(imageUrl, context);
            res.json({ success: true, data: analysis });
        } catch (error) {
            next(error);
        }
    }
);

/**
 * POST /api/analyze/text
 * Extract and read text from an image (OCR)
 */
router.post(
    '/text',
    authenticate,
    checkRole(['volunteer', 'blind_user']),
    async (req: Request, res: Response, next: NextFunction) => {
        try {
            const { imageUrl } = req.body;

            if (!imageUrl) {
                throw new AppError('imageUrl is required', 400, 'VALIDATION_ERROR');
            }

            const textResult = await aiService.extractText(imageUrl);
            res.json({ success: true, data: textResult });
        } catch (error) {
            next(error);
        }
    }
);

/**
 * POST /api/analyze/object
 * Detect and identify objects in an image
 */
router.post(
    '/object',
    authenticate,
    checkRole(['volunteer']),
    async (req: Request, res: Response, next: NextFunction) => {
        try {
            const { imageUrl } = req.body;

            if (!imageUrl) {
                throw new AppError('imageUrl is required', 400, 'VALIDATION_ERROR');
            }

            const objects = await aiService.detectObjects(imageUrl);
            res.json({ success: true, data: objects });
        } catch (error) {
            next(error);
        }
    }
);

export default router;
