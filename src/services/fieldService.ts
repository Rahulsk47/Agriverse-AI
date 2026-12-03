import { apiRequest } from '../lib/apiClient';
import { Field } from '../types/agriverse';

export const fieldService = {
  async listFields(farmId: string): Promise<Field[]> {
    return await apiRequest<Field[]>(`/farms/${farmId}/fields`);
  },

  async getField(fieldId: string): Promise<Field> {
    return await apiRequest<Field>(`/fields/${fieldId}`);
  },

  async createField(
    farmId: string,
    input: Omit<Field, 'id' | 'farmId' | 'lastUpdated' | 'pumpRuntimeTodayMin'>
  ): Promise<Field> {
    return await apiRequest<Field>(`/farms/${farmId}/fields`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  async updateField(fieldId: string, patch: Partial<Field>): Promise<Field> {
    return await apiRequest<Field>(`/fields/${fieldId}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
  },

  async deleteField(fieldId: string): Promise<{ deleted: boolean; fieldId: string }> {
    return await apiRequest<{ deleted: boolean; fieldId: string }>(`/fields/${fieldId}`, {
      method: 'DELETE',
    });
  },
};
