import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { authenticate, AuthenticatedRequest } from '../../middleware/authenticate.ts';
import { validateBody } from '../../middleware/validate.ts';
import { agriRepository } from '../../repositories/agriRepository.ts';

export const schedulesRouter = Router();

const createScheduleSchema = z.object({
  fieldId: z.string().min(1),
  fieldName: z.string().min(1),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, 'Start time must be in HH:MM format'),
  durationMinutes: z.number().min(5).max(240),
  daysOfWeek: z.array(z.string()).min(1),
  mode: z.enum(['manual', 'auto']).default('auto'),
  moistureTriggerBelowPct: z.number().min(10).max(65),
  enabled: z.boolean().default(true),
});

const updateScheduleSchema = createScheduleSchema.partial().extend({
  lastRunStatus: z.enum(['completed', 'skipped-rain', 'pending', 'failed']).optional(),
});

// GET /api/v1/farms/:farmId/schedules
schedulesRouter.get(
  '/farms/:farmId/schedules',
  authenticate,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const schedules = await agriRepository.listSchedulesByFarm(
        req.authUser!.uid,
        req.params.farmId
      );
      res.json({
        success: true,
        data: schedules,
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/farms/:farmId/schedules
schedulesRouter.post(
  '/farms/:farmId/schedules',
  authenticate,
  validateBody(createScheduleSchema),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const schedule = await agriRepository.createSchedule(
        req.authUser!.uid,
        req.params.farmId,
        req.body
      );
      res.status(201).json({
        success: true,
        data: schedule,
      });
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/v1/schedules/:scheduleId
schedulesRouter.patch(
  '/schedules/:scheduleId',
  authenticate,
  validateBody(updateScheduleSchema),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const schedule = await agriRepository.updateSchedule(
        req.authUser!.uid,
        req.params.scheduleId,
        req.body
      );
      res.json({
        success: true,
        data: schedule,
      });
    } catch (err) {
      next(err);
    }
  }
);

// DELETE /api/v1/schedules/:scheduleId
schedulesRouter.delete(
  '/schedules/:scheduleId',
  authenticate,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      await agriRepository.deleteSchedule(req.authUser!.uid, req.params.scheduleId);
      res.json({
        success: true,
        data: { deleted: true, scheduleId: req.params.scheduleId },
      });
    } catch (err) {
      next(err);
    }
  }
);
