import { User } from '../models/User.js';
import { RegistrationRequest } from '../models/RegistrationRequest.js';
import { Report } from '../models/Report.js';
import { ReportAssignment } from '../models/ReportAssignment.js';
import { AuditLog } from '../models/AuditLog.js';
import { AppError } from '../utils/errors.js';

function requireAdmin(user) {
  if (!['DIRECTOR', 'PRINCIPAL'].includes(user.designationId?.code)) {
    throw new AppError('Administrative dashboard access required', 403, 'FORBIDDEN');
  }
}

export async function dashboardSummary(req, res, next) {
  try {
    requireAdmin(req.user);
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const [totalEmployees, activeEmployees, pendingRegistrations, expectedToday, submittedToday, pending, overdue, corrections] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ accountStatus: 'ACTIVE' }),
      RegistrationRequest.countDocuments({ status: 'PENDING' }),
      ReportAssignment.countDocuments({ dueAt: { $gte: start }, submissionStatus: 'PENDING' }),
      Report.countDocuments({ submittedAt: { $gte: start } }),
      Report.countDocuments({ status: { $in: ['SUBMITTED', 'UNDER_REVIEW', 'RESUBMITTED'] } }),
      ReportAssignment.countDocuments({ dueAt: { $lt: new Date() }, submissionStatus: 'PENDING' }),
      Report.countDocuments({ status: 'CORRECTION_REQUIRED' })
    ]);
    const totalExpected = await ReportAssignment.countDocuments();
    const accepted = await Report.countDocuments({ status: 'ACCEPTED' });
    res.json({
      success: true,
      message: 'Dashboard summary',
      data: {
        totalEmployees,
        activeEmployees,
        pendingRegistrations,
        expectedToday,
        submittedToday,
        pendingReports: pending,
        overdueReports: overdue,
        correctionReports: corrections,
        compliancePercentage: totalExpected ? Math.round((accepted / totalExpected) * 100) : 0
      }
    });
  } catch (error) { next(error); }
}

export async function dashboardAnalytics(req, res, next) {
  try {
    requireAdmin(req.user);
    const statusDistribution = await Report.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);
    res.json({ success: true, message: 'Dashboard analytics', data: { statusDistribution } });
  } catch (error) { next(error); }
}

export async function auditLogs(req, res, next) {
  try {
    requireAdmin(req.user);
    const items = await AuditLog.find().sort({ createdAt: -1 }).limit(500).populate('actorId', 'fullName employeeId');
    res.json({ success: true, message: 'Audit logs', data: items });
  } catch (error) { next(error); }
}
