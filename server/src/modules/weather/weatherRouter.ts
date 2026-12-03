import { Router, Response, NextFunction } from 'express';
import { authenticate, AuthenticatedRequest } from '../../middleware/authenticate.ts';
import { agriRepository } from '../../repositories/agriRepository.ts';

export const weatherRouter = Router();

// GET /api/v1/farms/:farmId/weather
weatherRouter.get(
  '/farms/:farmId/weather',
  authenticate,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const observations = await agriRepository.getWeatherObservations(
        req.authUser!.uid,
        req.params.farmId
      );
      res.json({
        success: true,
        data: observations,
      });
    } catch (err) {
      next(err);
    }
  }
);
