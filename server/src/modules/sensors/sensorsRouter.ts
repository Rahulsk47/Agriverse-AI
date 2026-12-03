import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { authenticate, AuthenticatedRequest } from '../../middleware/authenticate.ts';
import { validateBody } from '../../middleware/validate.ts';
import { agriRepository } from '../../repositories/agriRepository.ts';

export const sensorsRouter = Router();

const ingestReadingSchema = z.object({
  farmId: z.string().min(1),
  fieldId: z.string().min(1),
  deviceId: z.string().optional(),
  soilMoistureVwcPct: z.number().min(0).max(100),
  temperatureC: z.number().min(-30).max(70),
  humidityPct: z.number().min(0).max(100),
  waterLevelPct: z.number().min(0).max(100).optional(),
  source: z.enum(['mqtt-device', 'simulated', 'manual']).default('simulated'),
  timestampLabel: z.string().optional(),
});

// GET /api/v1/fields/:fieldId/sensors/latest
sensorsRouter.get(
  '/fields/:fieldId/sensors/latest',
  authenticate,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const latest = await agriRepository.getLatestSensorReading(
        req.authUser!.uid,
        req.params.fieldId
      );
      res.json({
        success: true,
        data: latest,
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/fields/:fieldId/sensors/history
sensorsRouter.get(
  '/fields/:fieldId/sensors/history',
  authenticate,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const history = await agriRepository.getSensorHistory(req.authUser!.uid, req.params.fieldId);
      res.json({
        success: true,
        data: history,
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/sensors/readings
sensorsRouter.post(
  '/sensors/readings',
  authenticate,
  validateBody(ingestReadingSchema),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const reading = await agriRepository.ingestSensorReading(req.authUser!.uid, req.body);
      res.status(201).json({
        success: true,
        data: reading,
      });
    } catch (err) {
      next(err);
    }
  }
);
