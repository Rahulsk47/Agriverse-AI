import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { authenticate, AuthenticatedRequest } from '../../middleware/authenticate.ts';
import { validateBody } from '../../middleware/validate.ts';
import { rateLimit } from '../../middleware/rateLimit.ts';
import { agriRepository } from '../../repositories/agriRepository.ts';
import { aiService } from '../../services/aiService.ts';

export const aiRouter = Router();

const aiRateLimiter = rateLimit({
  windowMs: 60_000,
  maxRequests: 60,
  keyPrefix: 'ai-chat',
});

const aiChatSchema = z.object({
  farmId: z.string().min(1),
  fieldId: z.string().optional(),
  conversationId: z.string().optional(),
  prompt: z.string().min(1).max(2000),
  language: z.enum(['en', 'kn', 'hi']).default('en'),
  farmContext: z.record(z.string(), z.unknown()).optional(),
});

// POST /api/v1/ai/chat
aiRouter.post(
  '/ai/chat',
  authenticate,
  aiRateLimiter,
  validateBody(aiChatSchema),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const result = await aiService.generateKrishiMitraAdvisory(req.authUser!.uid, req.body);
      res.json({
        success: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/farms/:farmId/ai/conversations
aiRouter.get(
  '/farms/:farmId/ai/conversations',
  authenticate,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const conversations = await agriRepository.listAiConversations(
        req.authUser!.uid,
        req.params.farmId
      );
      res.json({
        success: true,
        data: conversations,
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/farms/:farmId/ai/recommendations
aiRouter.get(
  '/farms/:farmId/ai/recommendations',
  authenticate,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const recommendations = await agriRepository.getAiRecommendations(
        req.authUser!.uid,
        req.params.farmId
      );
      res.json({
        success: true,
        data: recommendations,
      });
    } catch (err) {
      next(err);
    }
  }
);
