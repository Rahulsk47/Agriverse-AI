import { agriRepository } from '../repositories/agriRepository.ts';
import { FarmNotification } from '../../../src/types/agriverse.ts';

export class NotificationService {
  public async listUserNotifications(userUid: string, farmId?: string): Promise<FarmNotification[]> {
    return await agriRepository.listNotifications(userUid, farmId);
  }

  public async createAlert(params: {
    farmId: string;
    userId?: string;
    title: string;
    message: string;
    category: FarmNotification['category'];
    severity: FarmNotification['severity'];
    linkedModule: FarmNotification['linkedModule'];
    linkedRecordId?: string;
  }): Promise<FarmNotification> {
    return await agriRepository.createNotification(params);
  }

  public async markAsRead(userUid: string, notificationId: string): Promise<FarmNotification> {
    return await agriRepository.markNotificationRead(userUid, notificationId);
  }
}

export const notificationService = new NotificationService();
