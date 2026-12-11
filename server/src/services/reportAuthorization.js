import { User } from '../models/User.js';

export function isTopAuthority(user) {
  return ['DIRECTOR', 'PRINCIPAL'].includes(user.designationId?.code);
}

export async function canViewReport(user, report) {
  if (isTopAuthority(user)) return true;
  if (report.submittedBy.toString() === user.id) return true;
  const subordinate = await User.findById(report.submittedBy).select('reportingManagerIds');
  if (!subordinate) return false;
  if (subordinate.reportingManagerIds.some((id) => id.toString() === user.id)) return true;
  const descendant = await isTransitiveSubordinate(report.submittedBy, user.id, new Set());
  return descendant;
}

async function isTransitiveSubordinate(employeeId, managerId, visited) {
  if (visited.has(employeeId.toString())) return false;
  visited.add(employeeId.toString());
  const employee = await User.findById(employeeId).select('reportingManagerIds');
  if (!employee) return false;
  for (const id of employee.reportingManagerIds) {
    if (id.toString() === managerId) return true;
    if (await isTransitiveSubordinate(id, managerId, visited)) return true;
  }
  return false;
}
