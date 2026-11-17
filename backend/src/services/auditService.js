import { AuditLog } from '../models/AuditLog.js';
import { logger } from '../utils/logger.js';

export class AuditService {
  async logAction({
    adminId,
    adminName,
    role,
    action,
    entity,
    entityId,
    previousValue = null,
    newValue = null,
    ipAddress = '',
    userAgent = '',
    notes = ''
  }) {
    try {
      await AuditLog.create({
        adminId,
        adminName,
        role,
        action,
        entity,
        entityId: entityId ? entityId.toString() : undefined,
        previousValue,
        newValue,
        ipAddress,
        userAgent,
        notes
      });
      logger.info(`[AUDIT] ${role} ${adminName} executed ${action} on ${entity} (${entityId || 'N/A'})`);
    } catch (err) {
      logger.error(`[AUDIT ERROR] Failed to record audit log: ${err.message}`);
    }
  }
}

export const auditService = new AuditService();

