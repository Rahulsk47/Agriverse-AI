import { apiRequest } from '../lib/apiClient';
import { FarmNotification, AuditEvent } from '../types/agriverse';

export const notificationService = {
  async listNotifications(farmId?: string): Promise<FarmNotification[]> {
    const query = farmId ? `?farmId=${encodeURIComponent(farmId)}` : '';
    return await apiRequest<FarmNotification[]>(`/notifications${query}`);
  },

  async markRead(notificationId: string): Promise<FarmNotification> {
    return await apiRequest<FarmNotification>(`/notifications/${notificationId}/read`, {
      method: 'PATCH',
    });
  },

  async listActivityLogs(farmId: string): Promise<AuditEvent[]> {
    return await apiRequest<AuditEvent[]>(`/farms/${farmId}/activity`);
  },
};
