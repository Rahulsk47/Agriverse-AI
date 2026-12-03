import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from './authenticate.ts';
import { agriRepository, FarmRole } from '../repositories/agriRepository.ts';

export function authorizeFarmRoles(
  allowedRoles: FarmRole[],
  resolveFarmId: (req: AuthenticatedRequest) => string | undefined
) {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const userUid = req.authUser?.uid;
      if (!userUid) {
        return res.status(401).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'User authentication required.',
          },
        });
      }

      const farmId = resolveFarmId(req);
      if (!farmId) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'BAD_REQUEST',
            message: 'Missing target farmId for authorization check.',
          },
        });
      }

      await agriRepository.assertFarmRole(userUid, farmId, allowedRoles);
      next();
    } catch (err: unknown) {
      next(err);
    }
  };
}
