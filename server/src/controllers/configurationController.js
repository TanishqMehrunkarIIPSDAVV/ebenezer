import { ReportCategory } from '../models/ReportCategory.js';
import { ReportAssignment } from '../models/ReportAssignment.js';
import { ReportTemplate } from '../models/ReportTemplate.js';
import { AppError } from '../utils/errors.js';
import { storeInGridFs } from '../services/excelFile.js';
import multer from 'multer';
import { env } from '../config/env.js';

export const templateUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.MAX_FILE_SIZE_MB * 1024 * 1024, files: 1 }
});

function requireTopAuthority(user) {
  if (!['DIRECTOR', 'PRINCIPAL'].includes(user.designationId?.code)) {
    throw new AppError('Top-level authority required', 403, 'FORBIDDEN');
  }
}

export async function listCategories(req, res, next) {
  try {
    const items = await ReportCategory.find().sort({ name: 1 });
    res.json({ success: true, message: 'Report categories', data: items });
  } catch (error) { next(error); }
}

export async function upsertCategory(req, res, next) {
  try {
    requireTopAuthority(req.user);
    const item = req.params.id
      ? await ReportCategory.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
      : await ReportCategory.create(req.body);
    if (!item) throw new AppError('Report category not found', 404, 'NOT_FOUND');
    res.status(req.params.id ? 200 : 201).json({ success: true, message: 'Report category saved', data: item });
  } catch (error) { next(error); }
}

export async function listAssignments(req, res, next) {
  try {
    const filter = req.user.designationId?.code === 'DIRECTOR' || req.user.designationId?.code === 'PRINCIPAL'
      ? {}
      : { employeeId: req.user.id };
    const items = await ReportAssignment.find(filter)
      .populate('employeeId', 'fullName employeeId')
      .populate('categoryId', 'name frequency');
    res.json({ success: true, message: 'Assignments', data: items });
  } catch (error) { next(error); }
}

export async function createAssignment(req, res, next) {
  try {
    requireTopAuthority(req.user);
    const item = await ReportAssignment.create(req.body);
    res.status(201).json({ success: true, message: 'Assignment created', data: item });
  } catch (error) { next(error); }
}

export async function listTemplates(req, res, next) {
  try {
    const items = await ReportTemplate.find({ isActive: true })
      .populate('categoryId', 'name')
      .populate('departmentId', 'name code')
      .sort({ createdAt: -1 });
    res.json({ success: true, message: 'Templates', data: items });
  } catch (error) { next(error); }
}

export async function uploadTemplate(req, res, next) {
  try {
    requireTopAuthority(req.user);
    if (!req.file) throw new AppError('Template Excel file is required', 400, 'FILE_REQUIRED');
    if (req.file.buffer.subarray(0, 4).toString('hex') !== '504b0304') {
      throw new AppError('Only XLSX template files are supported', 400, 'INVALID_EXCEL_FORMAT');
    }
    const fileId = await storeInGridFs(req.file.buffer, { uploadedBy: req.user.id, kind: 'TEMPLATE' });
    const item = await ReportTemplate.create({
      name: req.body.name,
      categoryId: req.body.categoryId,
      departmentId: req.body.departmentId || null,
      gridFsFileId: fileId,
      uploadedBy: req.user.id,
      version: Number(req.body.version) || 1
    });
    res.status(201).json({ success: true, message: 'Template uploaded', data: item });
  } catch (error) { next(error); }
}
