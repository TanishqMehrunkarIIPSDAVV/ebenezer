import { AuditLog } from '../models/AuditLog.js';

export async function writeAudit({
  actorId = null,
  action,
  resourceType,
  resourceId = null,
  metadata = {},
  outcome = 'SUCCESS',
  ipAddress = null
}) {
  await AuditLog.create({
    actorId,
    action,
    resourceType,
    resourceId,
    metadata,
    outcome,
    ipAddress
  });
}
