import { apiRequest } from '../lib/apiClient';
import { Device, DeviceStatus } from '../types/agriverse';

export const deviceService = {
  async listDevices(farmId: string): Promise<Device[]> {
    return await apiRequest<Device[]>(`/farms/${farmId}/devices`);
  },

  async createDevice(
    farmId: string,
    input: Omit<Device, 'id' | 'farmId' | 'lastSeen' | 'lastMeasurement' | 'mqttTopic'>
  ): Promise<Device> {
    return await apiRequest<Device>(`/farms/${farmId}/devices`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  async updateDeviceStatus(deviceId: string, status: DeviceStatus): Promise<Device> {
    return await apiRequest<Device>(`/devices/${deviceId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },
};
