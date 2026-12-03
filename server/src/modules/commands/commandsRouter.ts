import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { authenticate, AuthenticatedRequest } from '../../middleware/authenticate.ts';
import { validateBody } from '../../middleware/validate.ts';
import { agriRepository } from '../../repositories/agriRepository.ts';

export const commandsRouter = Router();

const ackCommandSchema = z.object({
  ackStatus: z.enum(['acknowledged', 'timeout', 'rejected']),
  details: z.string().optional(),
});

// GET /api/v1/farms/:farmId/commands
commandsRouter.get(
  '/farms/:farmId/commands',
  authenticate,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const commands = await agriRepository.listDeviceCommands(
        req.authUser!.uid,
        req.params.farmId
      );
      res.json({
        success: true,
        data: commands,
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/commands/:commandId/ack
commandsRouter.post(
  '/commands/:commandId/ack',
  authenticate,
  validateBody(ackCommandSchema),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const updated = await agriRepository.acknowledgeDeviceCommand(
        req.authUser!.uid,
        req.params.commandId,
        req.body.ackStatus,
        req.body.details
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
