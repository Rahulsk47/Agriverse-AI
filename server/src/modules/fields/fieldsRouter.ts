import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { authenticate, AuthenticatedRequest } from '../../middleware/authenticate.ts';
import { validateBody } from '../../middleware/validate.ts';
import { agriRepository } from '../../repositories/agriRepository.ts';

export const fieldsRouter = Router();

const createFieldSchema = z.object({
  name: z.string().min(2).max(140),
  zoneCode: z.string().min(1).max(60),
  sizeAcres: z.number().positive(),
  cropType: z.string().min(1).max(120),
  variety: z.string().min(1).max(120).default('Standard Variety'),
  plantingDate: z.string().default('2026-08-15'),
  growthStage: z.string().default('Vegetative Growth'),
  irrigationMethod: z.enum(['drip', 'sprinkler', 'surface', 'hydroponic-mist']).default('drip'),
  soilMoistureVwcPct: z.number().min(0).max(100).default(32),
  moistureThresholdLowPct: z.number().min(0).max(100).default(25),
  moistureThresholdHighPct: z.number().min(0).max(100).default(52),
  ambientTempC: z.number().default(28.5),
  humidityPct: z.number().min(0).max(100).default(62),
  nitrogenIndex: z.number().min(0).max(100).default(78),
  ndviScore: z.number().min(0).max(1).default(0.78),
  pumpActive: z.boolean().default(false),
  irrigationMode: z.enum(['manual', 'auto']).default('auto'),
  maxSafeRuntimeMin: z.number().positive().default(180),
  coordinates3D: z.tuple([z.number(), z.number(), z.number()]).default([0, 0, 0]),
});

const updateFieldSchema = createFieldSchema.partial();

// GET /api/v1/farms/:farmId/fields
fieldsRouter.get(
  '/farms/:farmId/fields',
  authenticate,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const fields = await agriRepository.listFieldsByFarm(req.authUser!.uid, req.params.farmId);
      res.json({
        success: true,
        data: fields,
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/farms/:farmId/fields
fieldsRouter.post(
  '/farms/:farmId/fields',
  authenticate,
  validateBody(createFieldSchema),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const field = await agriRepository.createField(
        req.authUser!.uid,
        req.params.farmId,
        req.body
      );
      res.status(201).json({
        success: true,
        data: field,
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/fields/:fieldId
fieldsRouter.get(
  '/fields/:fieldId',
  authenticate,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const field = await agriRepository.getFieldById(req.authUser!.uid, req.params.fieldId);
      res.json({
        success: true,
        data: field,
      });
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/v1/fields/:fieldId
fieldsRouter.patch(
  '/fields/:fieldId',
  authenticate,
  validateBody(updateFieldSchema),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const field = await agriRepository.updateField(
        req.authUser!.uid,
        req.params.fieldId,
        req.body
      );
      res.json({
        success: true,
        data: field,
      });
    } catch (err) {
      next(err);
    }
  }
);

// DELETE /api/v1/fields/:fieldId
fieldsRouter.delete(
  '/fields/:fieldId',
  authenticate,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      await agriRepository.deleteField(req.authUser!.uid, req.params.fieldId);
      res.json({
        success: true,
        data: { deleted: true, fieldId: req.params.fieldId },
      });
    } catch (err) {
      next(err);
    }
  }
);
