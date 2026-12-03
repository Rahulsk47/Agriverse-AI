import { apiRequest } from '../lib/apiClient';
import { IrrigationSchedule, Field, CommandExecutionState, Farm } from '../types/agriverse';

export interface IrrigationCommandResponse {
  allowed: boolean;
  validationOutcome: 'passed' | 'blocked-safety' | 'warning';
  reason: string;
  commandId: string;
  executionState: CommandExecutionState;
  updatedField: Field;
}

export const irrigationService = {
  async validateCommand(params: {
    fieldId: string;
    action: 'START_PUMP' | 'STOP_PUMP';
    durationMinutes?: number;
  }) {
    return await apiRequest<{
      allowed: boolean;
      validationOutcome: 'passed' | 'blocked-safety' | 'warning';
      reason: string;
      commandId: string;
    }>('/irrigation/validate', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  },

  async executeCommand(params: {
    fieldId: string;
    action: 'START_PUMP' | 'STOP_PUMP';
    durationMinutes?: number;
    actorLabel?: string;
  }): Promise<IrrigationCommandResponse> {
    return await apiRequest<IrrigationCommandResponse>('/irrigation/command', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  },

  async toggleEmergencyStop(farmId: string, active?: boolean): Promise<{ farm: Farm }> {
    return await apiRequest<{ farm: Farm }>('/irrigation/emergency-stop', {
      method: 'POST',
      body: JSON.stringify({ farmId, active }),
    });
  },

  async listSchedules(farmId: string): Promise<IrrigationSchedule[]> {
    return await apiRequest<IrrigationSchedule[]>(`/farms/${farmId}/schedules`);
  },

  async createSchedule(
    farmId: string,
    input: Omit<IrrigationSchedule, 'id' | 'farmId' | 'lastRunStatus'>
  ): Promise<IrrigationSchedule> {
    return await apiRequest<IrrigationSchedule>(`/farms/${farmId}/schedules`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  async updateSchedule(
    scheduleId: string,
    patch: Partial<IrrigationSchedule>
  ): Promise<IrrigationSchedule> {
    return await apiRequest<IrrigationSchedule>(`/schedules/${scheduleId}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
  },

  async deleteSchedule(scheduleId: string): Promise<{ deleted: boolean; scheduleId: string }> {
    return await apiRequest<{ deleted: boolean; scheduleId: string }>(
      `/schedules/${scheduleId}`,
      {
        method: 'DELETE',
      }
    );
  },
};
