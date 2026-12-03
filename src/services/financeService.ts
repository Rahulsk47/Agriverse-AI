import { apiRequest } from '../lib/apiClient';
import { ExpenseRecord, IncomeRecord } from '../types/agriverse';

export const financeService = {
  async listExpenses(farmId: string): Promise<ExpenseRecord[]> {
    return await apiRequest<ExpenseRecord[]>(`/farms/${farmId}/expenses`);
  },

  async createExpense(
    farmId: string,
    input: Omit<ExpenseRecord, 'id' | 'farmId'>
  ): Promise<ExpenseRecord> {
    return await apiRequest<ExpenseRecord>(`/farms/${farmId}/expenses`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  async updateExpense(
    expenseId: string,
    patch: Partial<ExpenseRecord>
  ): Promise<ExpenseRecord> {
    return await apiRequest<ExpenseRecord>(`/expenses/${expenseId}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
  },

  async deleteExpense(expenseId: string): Promise<{ deleted: boolean; expenseId: string }> {
    return await apiRequest<{ deleted: boolean; expenseId: string }>(`/expenses/${expenseId}`, {
      method: 'DELETE',
    });
  },

  async listIncomes(farmId: string): Promise<IncomeRecord[]> {
    return await apiRequest<IncomeRecord[]>(`/farms/${farmId}/incomes`);
  },

  async createIncome(
    farmId: string,
    input: Omit<IncomeRecord, 'id' | 'farmId'>
  ): Promise<IncomeRecord> {
    return await apiRequest<IncomeRecord>(`/farms/${farmId}/incomes`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  async getSummary(farmId: string) {
    return await apiRequest<{
      totalEstimatedExpensesInr: number;
      totalActualExpensesInr: number;
      recordedIncomeInr: number;
      projectedIncomeInr: number;
      realizedNetProfitInr: number;
      projectedFullSeasonNetInr: number;
      actualCostPerAcreInr: number;
      varianceInr: number;
    }>(`/farms/${farmId}/finance/summary`);
  },
};
