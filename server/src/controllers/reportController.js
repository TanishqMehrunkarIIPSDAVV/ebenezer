import crypto from 'node:crypto';
import multer from 'multer';
import { Report } from '../models/Report.js';
import { ReportVersion } from '../models/ReportVersion.js';
import { ReportReview } from '../models/ReportReview.js';
import { ReportCategory } from '../models/ReportCategory.js';
import { ReportAssignment } from '../models/ReportAssignment.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/errors.js';
import { canViewReport, isTopAuthority } from '../services/reportAuthorization.js';
import { writeAudit } from '../services/audit.js';
import {
  validateWorkbookBuffer,
  hashBuffer,
  storeInGridFs,
  readGridFsBuffer,
  parseWorkbookPreview
} from '../services/excelFile.js';
import { env } from '../config/env.js';

export const uploadMemory = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.MAX_FILE_SIZE_MB * 1024 * 1024, files: 1 }
});

function reportNumber() {
  return `EDRS-${new Date().getFullYear()}-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;
}

async function findSubordinateIds(managerId) {
  const ids = new Set();
  let frontier = [managerId];
  while (frontier.length) {
    const employees = await User.find({ reportingManagerIds: { $in: frontier } }).select('_id');
    const next = [];
    for (const employee of employees) {
      if (!ids.has(employee.id)) {
        ids.add(employee._id);
        next.push(employee._id);
      }
    }
    frontier = next;
  }
  return [...ids];
}

export async function listReports(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize) || 25));
    const filter = {};
    if (!isTopAuthority(req.user)) {
      const subordinateIds = await findSubordinateIds(req.user.id);
      filter.submittedBy = { $in: [req.user._id, ...subordinateIds] };
    }
    if (req.query.status) filter.status = req.query.status;
    if (req.query.categoryId) filter.categoryId = req.query.categoryId;
    if (req.query.departmentId) filter.departmentId = req.query.departmentId;
    if (req.query.employeeId) filter.submittedBy = req.query.employeeId;
    if (req.query.search) {
      filter.$or = [
        { title: { $regex: req.query.search, $options: 'i' } },
        { reportNumber: { $regex: req.query.search, $options: 'i' } }
      ];
    }
    const [items, total] = await Promise.all([
      Report.find(filter).sort({ createdAt: -1 }).skip((page - 1) * pageSize).limit(pageSize)
        .populate('submittedBy', 'fullName employeeId')
        .populate('departmentId', 'name code')
        .populate('categoryId', 'name'),
      Report.countDocuments(filter)
    ]);
    res.json({ success: true, message: 'Reports', data: { items, pagination: { page, pageSize, total } } });
  } catch (error) { next(error); }
}

export async function createReport(req, res, next) {
  try {
    if (!req.file) throw new AppError('Excel file is required', 400, 'FILE_REQUIRED');
    validateWorkbookBuffer(req.file.buffer);
    const category = await ReportCategory.findById(req.body.categoryId);
    if (!category || !category.isActive) throw new AppError('Report category is inactive or not found', 400, 'INVALID_CATEGORY');
    if (!req.body.reportingPeriod) throw new AppError('Reporting period is required', 400, 'REPORTING_PERIOD_REQUIRED');
    const existing = await Report.findOne({
      submittedBy: req.user.id,
      categoryId: req.body.categoryId,
      reportingPeriod: req.body.reportingPeriod,
      status: { $nin: ['CORRECTION_REQUIRED', 'REJECTED', 'DRAFT'] }
    });
    if (existing) throw new AppError('An active report already exists for this period', 409, 'DUPLICATE_REPORT');
    const submit = req.query.submit === 'true' || req.body.submit === 'true';
    const report = await Report.create({
      reportNumber: reportNumber(),
      title: req.body.title,
      categoryId: req.body.categoryId,
      assignmentId: req.body.assignmentId || null,
      submittedBy: req.user.id,
      departmentId: req.user.departmentId.id || req.user.departmentId,
      reportDate: req.body.reportDate,
      reportingPeriod: req.body.reportingPeriod,
      description: req.body.description || '',
      status: submit ? 'SUBMITTED' : 'DRAFT',
      submittedAt: submit ? new Date() : null
    });
    const fileId = await storeInGridFs(req.file.buffer, {
      reportId: report.id,
      uploadedBy: req.user.id,
      kind: 'REPORT'
    });
    const version = await ReportVersion.create({
      reportId: report.id,
      versionNumber: 1,
      gridFsFileId: fileId,
      originalFileName: req.file.originalname,
      fileSize: req.file.size,
      fileHash: hashBuffer(req.file.buffer),
      uploadedBy: req.user.id
    });
    report.currentVersionId = version.id;
    await report.save();
    if (req.body.assignmentId) {
      await ReportAssignment.findByIdAndUpdate(req.body.assignmentId, {
        submissionStatus: submit ? 'SUBMITTED' : 'PENDING',
        reportId: report.id
      });
    }
    await writeAudit({ actorId: req.user.id, action: submit ? 'REPORT_SUBMITTED' : 'REPORT_DRAFT_CREATED', resourceType: 'REPORT', resourceId: report.id, ipAddress: req.ip, metadata: { fileName: req.file.originalname } });
    res.status(201).json({ success: true, message: submit ? 'Report submitted' : 'Draft saved', data: report });
  } catch (error) { next(error); }
}

export async function getReport(req, res, next) {
  try {
    const report = await Report.findById(req.params.id)
      .populate('submittedBy', 'fullName employeeId')
      .populate('departmentId', 'name code')
      .populate('categoryId', 'name');
    if (!report) throw new AppError('Report not found', 404, 'NOT_FOUND');
    if (!(await canViewReport(req.user, report))) throw new AppError('Not authorized to view this report', 403, 'FORBIDDEN');
    res.json({ success: true, message: 'Report', data: report });
  } catch (error) { next(error); }
}

export async function previewReport(req, res, next) {
  try {
    const report = await Report.findById(req.params.id);
    if (!report) throw new AppError('Report not found', 404, 'NOT_FOUND');
    if (!(await canViewReport(req.user, report))) throw new AppError('Not authorized to preview this report', 403, 'FORBIDDEN');
    const version = await ReportVersion.findById(report.currentVersionId);
    if (!version) throw new AppError('Report file is unavailable', 404, 'FILE_NOT_FOUND');
    const buffer = await readGridFsBuffer(version.gridFsFileId);
    const preview = await parseWorkbookPreview(buffer);
    await writeAudit({ actorId: req.user.id, action: 'REPORT_PREVIEWED', resourceType: 'REPORT', resourceId: report.id, ipAddress: req.ip });
    res.json({ success: true, message: 'Excel preview', data: { report, preview } });
  } catch (error) { next(error); }
}

export async function downloadReport(req, res, next) {
  try {
    const report = await Report.findById(req.params.id);
    if (!report) throw new AppError('Report not found', 404, 'NOT_FOUND');
    if (!(await canViewReport(req.user, report))) throw new AppError('Not authorized to download this report', 403, 'FORBIDDEN');
    const version = await ReportVersion.findById(report.currentVersionId);
    if (!version) throw new AppError('Report file is unavailable', 404, 'FILE_NOT_FOUND');
    const buffer = await readGridFsBuffer(version.gridFsFileId);
    await writeAudit({ actorId: req.user.id, action: 'REPORT_DOWNLOADED', resourceType: 'REPORT', resourceId: report.id, ipAddress: req.ip });
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${version.originalFileName.replace(/[^a-zA-Z0-9._-]/g, '_')}"`);
    res.send(buffer);
  } catch (error) { next(error); }
}

export async function submitReport(req, res, next) {
  try {
    const report = await Report.findById(req.params.id);
    if (!report) throw new AppError('Report not found', 404, 'NOT_FOUND');
    if (report.submittedBy.toString() !== req.user.id) throw new AppError('Not authorized', 403, 'FORBIDDEN');
    if (report.status !== 'DRAFT' && report.status !== 'CORRECTION_REQUIRED') {
      throw new AppError('Report cannot be submitted in its current state', 409, 'INVALID_TRANSITION');
    }
    report.status = report.status === 'CORRECTION_REQUIRED' ? 'RESUBMITTED' : 'SUBMITTED';
    report.submittedAt = new Date();
    await report.save();
    await writeAudit({ actorId: req.user.id, action: 'REPORT_SUBMITTED', resourceType: 'REPORT', resourceId: report.id, ipAddress: req.ip });
    res.json({ success: true, message: 'Report submitted', data: report });
  } catch (error) { next(error); }
}

export async function reviewReport(req, res, next) {
  try {
    const report = await Report.findById(req.params.id);
    if (!report) throw new AppError('Report not found', 404, 'NOT_FOUND');
    if (!(await canViewReport(req.user, report)) || report.submittedBy.toString() === req.user.id) {
      throw new AppError('Not authorized to review this report', 403, 'FORBIDDEN');
    }
    const allowed = {
      UNDER_REVIEW: ['SUBMITTED', 'RESUBMITTED'],
      ACCEPTED: ['UNDER_REVIEW', 'SUBMITTED', 'RESUBMITTED'],
      CORRECTION_REQUIRED: ['UNDER_REVIEW', 'SUBMITTED', 'RESUBMITTED'],
      REJECTED: ['UNDER_REVIEW', 'SUBMITTED', 'RESUBMITTED']
    };
    const action = req.body.action;
    if (!allowed[action]) throw new AppError('Invalid review action', 400, 'INVALID_REVIEW_ACTION');
    if (!allowed[action].includes(report.status)) {
      throw new AppError('Report workflow transition is not allowed', 409, 'INVALID_TRANSITION');
    }
    if (['CORRECTION_REQUIRED', 'REJECTED'].includes(action) && !String(req.body.remarks || '').trim()) {
      throw new AppError('Remarks are required for this review action', 400, 'REMARKS_REQUIRED');
    }
    report.status = action;
    report.reviewedBy = req.user.id;
    report.reviewedAt = new Date();
    await report.save();
    await ReportReview.create({
      reportId: report.id,
      versionId: report.currentVersionId,
      reviewerId: req.user.id,
      action,
      remarks: req.body.remarks || ''
    });
    await writeAudit({ actorId: req.user.id, action: `REPORT_${action}`, resourceType: 'REPORT', resourceId: report.id, ipAddress: req.ip, metadata: { remarks: req.body.remarks || '' } });
    res.json({ success: true, message: 'Report review saved', data: report });
  } catch (error) { next(error); }
}

export async function resubmitReport(req, res, next) {
  try {
    if (!req.file) throw new AppError('Excel file is required', 400, 'FILE_REQUIRED');
    validateWorkbookBuffer(req.file.buffer);
    const report = await Report.findById(req.params.id);
    if (!report) throw new AppError('Report not found', 404, 'NOT_FOUND');
    if (report.submittedBy.toString() !== req.user.id) throw new AppError('Not authorized', 403, 'FORBIDDEN');
    if (!['CORRECTION_REQUIRED', 'REJECTED'].includes(report.status)) {
      throw new AppError('Report is not eligible for resubmission', 409, 'INVALID_TRANSITION');
    }
    const latest = await ReportVersion.findOne({ reportId: report.id }).sort({ versionNumber: -1 });
    const fileId = await storeInGridFs(req.file.buffer, { reportId: report.id, uploadedBy: req.user.id, kind: 'REPORT' });
    const version = await ReportVersion.create({
      reportId: report.id,
      versionNumber: latest ? latest.versionNumber + 1 : 1,
      gridFsFileId: fileId,
      originalFileName: req.file.originalname,
      fileSize: req.file.size,
      fileHash: hashBuffer(req.file.buffer),
      uploadedBy: req.user.id,
      versionRemarks: req.body.remarks || ''
    });
    report.currentVersionId = version.id;
    report.status = 'RESUBMITTED';
    report.submittedAt = new Date();
    await report.save();
    await writeAudit({ actorId: req.user.id, action: 'REPORT_RESUBMITTED', resourceType: 'REPORT', resourceId: report.id, ipAddress: req.ip, metadata: { version: version.versionNumber } });
    res.json({ success: true, message: 'Corrected report resubmitted', data: report });
  } catch (error) { next(error); }
}

export async function reportHistory(req, res, next) {
  try {
    const report = await Report.findById(req.params.id);
    if (!report) throw new AppError('Report not found', 404, 'NOT_FOUND');
    if (!(await canViewReport(req.user, report))) throw new AppError('Not authorized', 403, 'FORBIDDEN');
    const [versions, reviews] = await Promise.all([
      ReportVersion.find({ reportId: report.id }).sort({ versionNumber: 1 }).populate('uploadedBy', 'fullName employeeId'),
      ReportReview.find({ reportId: report.id }).sort({ createdAt: 1 }).populate('reviewerId', 'fullName employeeId')
    ]);
    res.json({ success: true, message: 'Report history', data: { versions, reviews } });
  } catch (error) { next(error); }
}
