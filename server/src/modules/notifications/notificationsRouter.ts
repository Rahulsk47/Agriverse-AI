import { Router, Response, NextFunction } from 'express';
import { authenticate, AuthenticatedRequest } from '../../middleware/authenticate.ts';
import { notificationService } from '../../services/notificationService.ts';

export const notificationsRouter = Router();

// GET /api/v1/notifications
notificationsRouter.get(
  '/notifications',
  authenticate,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const farmId = typeof req.query.farmId === 'string' ? req.query.farmId : undefined;
      const notifications = await notificationService.listUserNotifications(
        req.authUser!.uid,
        farmId
      );
      res.json({
        success: true,
        data: notifications,
      });
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/v1/notifications/:notificationId/read
notificationsRouter.patch(
  '/notifications/:notificationId/read',
  authenticate,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const updated = await notificationService.markAsRead(
        req.authUser!.uid,
        req.params.notificationId
      );
      res.json({
        success: true,
        data: updated,
      });
    } catch (err) {
      next(err);
    }
  }
);
