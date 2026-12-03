import { agriRepository } from '../repositories/agriRepository.ts';
import { AuditEvent } from '../../../src/types/agriverse.ts';

export class AuditService {
  public async logActivity(params: {
    farmId: string;
    fieldId?: string;
    actorUserId?: string;
    actor: string;
    action: string;
    targetResource: string;
    validationOutcome: AuditEvent['validationOutcome'];
    executionStatus: AuditEvent['executionStatus'];
    commandId: string;
    details: string;
  }): Promise<AuditEvent> {
    return await agriRepository.recordActivityLog(params);
  }

  public async getFarmActivityLogs(userUid: string, farmId: string): Promise<AuditEvent[]> {
    return await agriRepository.listActivityLogs(userUid, farmId);
  }
}

export const auditService = new AuditService();
