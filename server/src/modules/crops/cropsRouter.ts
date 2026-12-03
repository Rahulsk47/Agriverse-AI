import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { authenticate, AuthenticatedRequest } from '../../middleware/authenticate.ts';
import { validateBody } from '../../middleware/validate.ts';
import { agriRepository } from '../../repositories/agriRepository.ts';

export const cropsRouter = Router();

const createCropCycleSchema = z.object({
  cropId: z.string().optional(),
  cropName: z.string().min(1).max(120),
  variety: z.string().min(1).max(120),
  seasonName: z.string().default('Kharif / Rabi'),
  plantingDate: z.string(),
  expectedHarvestDate: z.string(),
  actualHarvestDate: z.string().optional(),
  growthStage: z.string().default('Seedling Establishment'),
  status: z.enum(['active', 'harvested', 'planned']).default('active'),
  expectedYieldQuintals: z.number().nonnegative().default(0),
  actualYieldQuintals: z.number().nonnegative().optional(),
  notes: z.string().default(''),
});

// GET /api/v1/farms/:farmId/crops
cropsRouter.get(
  '/farms/:farmId/crops',
  authenticate,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const crops = await agriRepository.listCropsByFarm(req.authUser!.uid, req.params.farmId);
      res.json({
        success: true,
        data: crops,
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/fields/:fieldId/crop-cycles
cropsRouter.get(
  '/fields/:fieldId/crop-cycles',
  authenticate,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const cycles = await agriRepository.listCropCyclesByField(
        req.authUser!.uid,
        req.params.fieldId
      );
      res.json({
        success: true,
        data: cycles,
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/fields/:fieldId/crop-cycles
cropsRouter.post(
  '/fields/:fieldId/crop-cycles',
  authenticate,
  validateBody(createCropCycleSchema),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const cycle = await agriRepository.createCropCycle(
        req.authUser!.uid,
        req.params.fieldId,
        req.body
      );
      res.status(201).json({
        success: true,
        data: cycle,
      });
    } catch (err) {
      next(err);
    }
  }
);
