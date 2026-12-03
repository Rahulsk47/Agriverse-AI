import { apiRequest } from '../lib/apiClient';
import { Farm } from '../types/agriverse';

export const farmService = {
  async listFarms(): Promise<Farm[]> {
    return await apiRequest<Farm[]>('/farms');
  },

  async getFarm(farmId: string): Promise<Farm> {
    return await apiRequest<Farm>(`/farms/${farmId}`);
  },

  async createFarm(input: Omit<Farm, 'id' | 'createdAt' | 'emergencyStopActive'>): Promise<Farm> {
    return await apiRequest<Farm>('/farms', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  async updateFarm(farmId: string, patch: Partial<Farm>): Promise<Farm> {
    return await apiRequest<Farm>(`/farms/${farmId}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
  },

  async deleteFarm(farmId: string): Promise<{ deleted: boolean; farmId: string }> {
    return await apiRequest<{ deleted: boolean; farmId: string }>(`/farms/${farmId}`, {
      method: 'DELETE',
    });
  },
};
