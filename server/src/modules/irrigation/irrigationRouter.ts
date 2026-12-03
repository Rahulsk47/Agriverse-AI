import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { authenticate, AuthenticatedRequest } from '../../middleware/authenticate.ts';
import { validateBody } from '../../middleware/validate.ts';
import { rateLimit } from '../../middleware/rateLimit.ts';
import { agriRepository } from '../../repositories/agriRepository.ts';
import { mqttService } from '../../services/mqttService.ts';

export const irrigationRouter = Router();

const commandRateLimiter = rateLimit({
  windowMs: 60_000,
  maxRequests: 120,
  keyPrefix: 'irrigation-command',
});

const validateCommandSchema = z.object({
  fieldId: z.string().min(1),
  action: z.enum(['START_PUMP', 'STOP_PUMP']),
  durationMinutes: z.number().min(1).max(240).default(30),
});

const executeCommandSchema = z.object({
  fieldId: z.string().min(1),
  action: z.enum(['START_PUMP', 'STOP_PUMP']),
  durationMinutes: z.number().min(1).max(240).default(30),
  actorLabel: z.string().optional(),
});

const emergencyStopSchema = z.object({
  farmId: z.string().min(1),
  active: z.boolean().optional(),
});

// POST /api/v1/irrigation/validate
irrigationRouter.post(
  '/irrigation/validate',
  authenticate,
  validateBody(validateCommandSchema),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const validation = await agriRepository.validateIrrigation(req.authUser!.uid, req.body);
      res.json({
        success: true,
        data: validation,
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/irrigation/command
irrigationRouter.post(
  '/irrigation/command',
  authenticate,
  commandRateLimiter,
  validateBody(executeCommandSchema),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const result = await mqttService.dispatchIrrigationCommand(req.authUser!.uid, req.body);
      res.json({
        success: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/irrigation/emergency-stop
irrigationRouter.post(
  '/irrigation/emergency-stop',
  authenticate,
  commandRateLimiter,
  validateBody(emergencyStopSchema),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const result = await mqttService.publishEmergencyStop(
        req.authUser!.uid,
        req.body.farmId,
        req.body.active
      );
      res.json({
        success: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/farms/:farmId/irrigation-runs
irrigationRouter.get(
  '/farms/:farmId/irrigation-runs',
  authenticate,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const runs = await agriRepository.listIrrigationRuns(req.authUser!.uid, req.params.farmId);
      res.json({
        success: true,
        data: runs,
      });
    } catch (err) {
      next(err);
    }
  }
);
