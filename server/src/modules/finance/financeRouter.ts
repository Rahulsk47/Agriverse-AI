import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { authenticate, AuthenticatedRequest } from '../../middleware/authenticate.ts';
import { validateBody } from '../../middleware/validate.ts';
import { agriRepository } from '../../repositories/agriRepository.ts';

export const financeRouter = Router();

const createExpenseSchema = z.object({
  fieldId: z.string().min(1),
  cropName: z.string().min(1),
  category: z.enum([
    'Seeds',
    'Fertilizer',
    'Labour',
    'Irrigation',
    'Energy',
    'Machinery',
    'Transport',
    'Other',
  ]),
  description: z.string().min(1).max(240),
  estimatedAmountInr: z.number().nonnegative().default(0),
  actualAmountInr: z.number().nonnegative(),
  date: z.string().min(4),
});

const updateExpenseSchema = createExpenseSchema.partial();

const createIncomeSchema = z.object({
  cropName: z.string().min(1),
  buyerOrMandi: z.string().min(1),
  quantityQuintals: z.number().positive(),
  pricePerQuintalInr: z.number().nonnegative(),
  totalAmountInr: z.number().nonnegative(),
  date: z.string().min(4),
  status: z.enum(['Recorded Sale', 'Estimated Projection']).default('Recorded Sale'),
});

// GET /api/v1/farms/:farmId/expenses
financeRouter.get(
  '/farms/:farmId/expenses',
  authenticate,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const expenses = await agriRepository.listExpenses(req.authUser!.uid, req.params.farmId);
      res.json({
        success: true,
        data: expenses,
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/farms/:farmId/expenses
financeRouter.post(
  '/farms/:farmId/expenses',
  authenticate,
  validateBody(createExpenseSchema),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const expense = await agriRepository.createExpense(
        req.authUser!.uid,
        req.params.farmId,
        req.body
      );
      res.status(201).json({
        success: true,
        data: expense,
      });
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/v1/expenses/:expenseId
financeRouter.patch(
  '/expenses/:expenseId',
  authenticate,
  validateBody(updateExpenseSchema),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const expense = await agriRepository.updateExpense(
        req.authUser!.uid,
        req.params.expenseId,
        req.body
      );
      res.json({
        success: true,
        data: expense,
      });
    } catch (err) {
      next(err);
    }
  }
);

// DELETE /api/v1/expenses/:expenseId
financeRouter.delete(
  '/expenses/:expenseId',
  authenticate,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      await agriRepository.deleteExpense(req.authUser!.uid, req.params.expenseId);
      res.json({
        success: true,
        data: { deleted: true, expenseId: req.params.expenseId },
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/farms/:farmId/incomes
financeRouter.get(
  '/farms/:farmId/incomes',
  authenticate,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const incomes = await agriRepository.listIncomes(req.authUser!.uid, req.params.farmId);
      res.json({
        success: true,
        data: incomes,
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/farms/:farmId/incomes
financeRouter.post(
  '/farms/:farmId/incomes',
  authenticate,
  validateBody(createIncomeSchema),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const income = await agriRepository.createIncome(
        req.authUser!.uid,
        req.params.farmId,
        req.body
      );
      res.status(201).json({
        success: true,
        data: income,
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/farms/:farmId/finance/summary
financeRouter.get(
  '/farms/:farmId/finance/summary',
  authenticate,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const summary = await agriRepository.getFinanceSummary(req.authUser!.uid, req.params.farmId);
      res.json({
        success: true,
        data: summary,
      });
    } catch (err) {
      next(err);
    }
  }
);
