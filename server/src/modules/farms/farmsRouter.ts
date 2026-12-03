import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { authenticate, AuthenticatedRequest } from '../../middleware/authenticate.ts';
import { validateBody } from '../../middleware/validate.ts';
import { agriRepository } from '../../repositories/agriRepository.ts';

export const farmsRouter = Router();

const createFarmSchema = z.object({
  name: z.string().min(2).max(140),
  location: z.string().min(2).max(200),
  district: z.string().min(2).max(100),
  state: z.string().min(2).max(100),
  totalAreaAcres: z.number().positive(),
  cultivatedAreaAcres: z.number().nonnegative(),
  soilType: z.string().min(2).max(120),
  waterSource: z.string().min(2).max(140),
  reservoirLevelPct: z.number().min(0).max(100).default(80),
});

const updateFarmSchema = createFarmSchema.partial().extend({
  emergencyStopActive: z.boolean().optional(),
});

const membershipSchema = z.object({
  targetUserId: z.string().min(2),
  role: z.enum(['owner', 'manager', 'operator', 'viewer']),
});

// GET /api/v1/farms
farmsRouter.get(
  '/farms',
  authenticate,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const farms = await agriRepository.listFarmsForUser(req.authUser!.uid);
      res.json({
        success: true,
        data: farms,
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/farms
farmsRouter.post(
  '/farms',
  authenticate,
  validateBody(createFarmSchema),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const farm = await agriRepository.createFarm(req.authUser!.uid, req.body);
      res.status(201).json({
        success: true,
        data: farm,
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/farms/:farmId
farmsRouter.get(
  '/farms/:farmId',
  authenticate,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const farm = await agriRepository.getFarmById(req.authUser!.uid, req.params.farmId);
      res.json({
        success: true,
        data: farm,
      });
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/v1/farms/:farmId
farmsRouter.patch(
  '/farms/:farmId',
  authenticate,
  validateBody(updateFarmSchema),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const farm = await agriRepository.updateFarm(req.authUser!.uid, req.params.farmId, req.body);
      res.json({
        success: true,
        data: farm,
      });
    } catch (err) {
      next(err);
    }
  }
);

// DELETE /api/v1/farms/:farmId
farmsRouter.delete(
  '/farms/:farmId',
  authenticate,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      await agriRepository.deleteFarm(req.authUser!.uid, req.params.farmId);
      res.json({
        success: true,
        data: { deleted: true, farmId: req.params.farmId },
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/farms/:farmId/memberships
farmsRouter.get(
  '/farms/:farmId/memberships',
  authenticate,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const memberships = await agriRepository.listFarmMemberships(
        req.authUser!.uid,
        req.params.farmId
      );
      res.json({
        success: true,
        data: memberships,
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/farms/:farmId/memberships
farmsRouter.post(
  '/farms/:farmId/memberships',
  authenticate,
  validateBody(membershipSchema),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const membership = await agriRepository.addOrUpdateFarmMembership(req.authUser!.uid, {
        farmId: req.params.farmId,
        targetUserId: req.body.targetUserId,
        role: req.body.role,
      });
      res.status(201).json({
        success: true,
        data: membership,
      });
    } catch (err) {
      next(err);
    }
  }
);
