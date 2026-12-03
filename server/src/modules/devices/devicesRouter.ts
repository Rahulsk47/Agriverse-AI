import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { authenticate, AuthenticatedRequest } from '../../middleware/authenticate.ts';
import { validateBody } from '../../middleware/validate.ts';
import { agriRepository } from '../../repositories/agriRepository.ts';

export const devicesRouter = Router();

const createDeviceSchema = z.object({
  fieldId: z.string().min(1),
  name: z.string().min(2).max(140),
  type: z.enum([
    'soil-sensor',
    'pump-controller',
    'weather-station',
    'water-level',
    'autonomous-drone',
    'electric-tractor',
  ]),
  status: z.enum(['online', 'offline', 'stale', 'fault']).default('online'),
  batteryPct: z.number().min(0).max(100).default(100),
  signalRssiDbm: z.number().default(-62),
  firmwareVersion: z.string().default('v3.2.0-tls'),
  lastMeasurement: z.string().optional(),
  mqttTopic: z.string().optional(),
});

const updateDeviceSchema = z.object({
  name: z.string().min(2).max(140).optional(),
  status: z.enum(['online', 'offline', 'stale', 'fault']).optional(),
  batteryPct: z.number().min(0).max(100).optional(),
  signalRssiDbm: z.number().optional(),
  firmwareVersion: z.string().optional(),
});

// GET /api/v1/farms/:farmId/devices
devicesRouter.get(
  '/farms/:farmId/devices',
  authenticate,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const devices = await agriRepository.listDevicesByFarm(req.authUser!.uid, req.params.farmId);
      res.json({
        success: true,
        data: devices,
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/farms/:farmId/devices
devicesRouter.post(
  '/farms/:farmId/devices',
  authenticate,
  validateBody(createDeviceSchema),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const device = await agriRepository.createDevice(
        req.authUser!.uid,
        req.params.farmId,
        req.body
      );
      res.status(201).json({
        success: true,
        data: device,
      });
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/v1/devices/:deviceId
devicesRouter.patch(
  '/devices/:deviceId',
  authenticate,
  validateBody(updateDeviceSchema),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const device = await agriRepository.updateDevice(
        req.authUser!.uid,
        req.params.deviceId,
        req.body
      );
      res.json({
        success: true,
        data: device,
      });
    } catch (err) {
      next(err);
    }
  }
);
