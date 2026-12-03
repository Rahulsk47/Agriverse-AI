import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { authenticate, AuthenticatedRequest } from '../../middleware/authenticate.ts';
import { validateBody } from '../../middleware/validate.ts';
import { rateLimit } from '../../middleware/rateLimit.ts';
import { agriRepository } from '../../repositories/agriRepository.ts';

export const profilesRouter = Router();

const authLimiter = rateLimit({
  windowMs: 60_000,
  maxRequests: 60,
  keyPrefix: 'auth',
});

const syncProfileSchema = z.object({
  fullName: z.string().min(1).max(120).optional(),
  phone: z.string().max(40).optional(),
  district: z.string().max(80).optional(),
  state: z.string().max(80).optional(),
});

const updateProfileSchema = z.object({
  fullName: z.string().min(1).max(120).optional(),
  phone: z.string().max(40).optional(),
  roleTitle: z.string().max(80).optional(),
  preferredLanguage: z.enum(['en', 'kn', 'hi']).optional(),
  experienceMode: z.enum(['farmer', 'advanced']).optional(),
  district: z.string().max(80).optional(),
  state: z.string().max(80).optional(),
  avatarUrl: z.string().url().optional(),
});

// POST /api/v1/auth/sync — Synchronizes authenticated Firebase user with Cloud SQL users + profiles
profilesRouter.post(
  '/auth/sync',
  authLimiter,
  authenticate,
  validateBody(syncProfileSchema),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const user = req.authUser!;
      const profile = await agriRepository.ensureUserProfile(
        user.uid,
        user.email,
        req.body.fullName || user.name,
        {
          phone: req.body.phone,
          district: req.body.district,
          state: req.body.state,
        }
      );
      if (req.body.fullName || req.body.phone || req.body.district || req.body.state) {
        const updated = await agriRepository.updateProfile(user.uid, req.body);
        return res.json({
          success: true,
          data: {
            authenticated: true,
            authProvider: user.authProvider,
            profile: updated,
          },
        });
      }
      return res.json({
        success: true,
        data: {
          authenticated: true,
          authProvider: user.authProvider,
          profile,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/auth/session — Restores authenticated session from verified Firebase token
profilesRouter.get(
  '/auth/session',
  authenticate,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const user = req.authUser!;
      const profile = await agriRepository.ensureUserProfile(user.uid, user.email, user.name);
      res.json({
        success: true,
        data: {
          authenticated: true,
          authProvider: user.authProvider,
          profile,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/auth/logout — Acknowledges client Firebase sign-out
profilesRouter.post(
  '/auth/logout',
  authenticate,
  (_req: AuthenticatedRequest, res: Response) => {
    res.json({
      success: true,
      data: { loggedOut: true },
    });
  }
);

// GET /api/v1/profile — Returns authenticated farmer profile from Cloud SQL
profilesRouter.get(
  '/profile',
  authenticate,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const user = req.authUser!;
      const profile = await agriRepository.ensureUserProfile(user.uid, user.email, user.name);
      res.json({
        success: true,
        data: profile,
      });
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/v1/profile — Updates authenticated farmer profile in Cloud SQL
profilesRouter.patch(
  '/profile',
  authenticate,
  validateBody(updateProfileSchema),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const user = req.authUser!;
      await agriRepository.ensureUserProfile(user.uid, user.email, user.name);
      const updated = await agriRepository.updateProfile(user.uid, req.body);
      res.json({
        success: true,
        data: updated,
      });
    } catch (err) {
      next(err);
    }
  }
);
