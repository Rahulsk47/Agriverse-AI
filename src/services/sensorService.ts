import { apiRequest } from '../lib/apiClient';
import { SensorReadingPoint } from '../types/agriverse';

export const sensorService = {
  async getLatestReading(fieldId: string): Promise<SensorReadingPoint | null> {
    return await apiRequest<SensorReadingPoint | null>(`/fields/${fieldId}/sensors/latest`);
  },

  async getSensorHistory(fieldId: string): Promise<SensorReadingPoint[]> {
    return await apiRequest<SensorReadingPoint[]>(`/fields/${fieldId}/sensors/history`);
  },

  async ingestReading(input: {
    farmId: string;
    fieldId: string;
    deviceId?: string;
    soilMoistureVwcPct: number;
    temperatureC: number;
    humidityPct: number;
    waterLevelPct?: number;
    source?: 'mqtt-device' | 'simulated' | 'manual';
  }): Promise<SensorReadingPoint> {
    return await apiRequest<SensorReadingPoint>('/sensors/readings', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },
};
