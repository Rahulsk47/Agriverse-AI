import { Router, Response, NextFunction } from 'express';
import { authenticate, AuthenticatedRequest } from '../../middleware/authenticate.ts';
import { auditService } from '../../services/auditService.ts';

export const activityRouter = Router();

// GET /api/v1/farms/:farmId/activity
activityRouter.get(
  '/farms/:farmId/activity',
  authenticate,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const logs = await auditService.getFarmActivityLogs(req.authUser!.uid, req.params.farmId);
      res.json({
        success: true,
        data: logs,
      });
    } catch (err) {
      next(err);
    }
  }
);
