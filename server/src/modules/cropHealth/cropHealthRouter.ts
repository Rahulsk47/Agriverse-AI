import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { authenticate, AuthenticatedRequest } from '../../middleware/authenticate.ts';
import { validateBody } from '../../middleware/validate.ts';
import { agriRepository } from '../../repositories/agriRepository.ts';
import { storageService } from '../../services/storageService.ts';

export const cropHealthRouter = Router();

const createCropHealthSchema = z.object({
  fieldId: z.string().optional(),
  specimenName: z.string().min(1),
  fieldLabel: z.string().min(1),
  cropLabel: z.string().min(1),
  imageStoragePath: z.string().optional(),
  possibleProblem: z.string().min(1),
  visibleSymptoms: z.string().min(1),
  possibleCauses: z.string().min(1),
  recommendedNextSteps: z.array(z.string()).default([]),
  confidenceOrUncertainty: z.string().default('Preliminary Assessment Only'),
  whenExpertVerificationNeeded: z
    .string()
    .default('Consult KVK plant clinic (1800-180-1551) before applying chemical sprays.'),
});

const uploadStorageSchema = z.object({
  bucketId: z.enum(['crop-images', 'farm-documents', 'generated-reports', 'user-avatars']),
  farmId: z.string().optional(),
  originalFilename: z.string().min(1).max(200),
  mimeType: z.string().min(3),
  sizeBytes: z.number().int().positive(),
  contentBase64: z.string().optional(),
});

// GET /api/v1/farms/:farmId/crop-health
cropHealthRouter.get(
  '/farms/:farmId/crop-health',
  authenticate,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const reports = await agriRepository.listCropHealthReports(
        req.authUser!.uid,
        req.params.farmId
      );
      res.json({
        success: true,
        data: reports,
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/farms/:farmId/crop-health
cropHealthRouter.post(
  '/farms/:farmId/crop-health',
  authenticate,
  validateBody(createCropHealthSchema),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const report = await agriRepository.createCropHealthReport(
        req.authUser!.uid,
        req.params.farmId,
        req.body
      );
      res.status(201).json({
        success: true,
        data: report,
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/storage/upload
cropHealthRouter.post(
  '/storage/upload',
  authenticate,
  validateBody(uploadStorageSchema),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const file = await storageService.uploadFile(req.authUser!.uid, req.body);
      res.status(201).json({
        success: true,
        data: file,
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/storage/:fileId
cropHealthRouter.get(
  '/storage/:fileId',
  authenticate,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const file = await storageService.getFile(req.authUser!.uid, req.params.fileId);
      res.json({
        success: true,
        data: file,
      });
    } catch (err) {
      next(err);
    }
  }
);
