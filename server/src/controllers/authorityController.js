import { Designation } from '../models/Designation.js';
import { Department } from '../models/Department.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/errors.js';
import { writeAudit } from '../services/audit.js';

function requireTopAuthority(user) {
  if (!['DIRECTOR', 'PRINCIPAL'].includes(user.designationId?.code)) {
    throw new AppError('Top-level authority required', 403, 'FORBIDDEN');
  }
}

export async function listDesignations(req, res, next) {
  try {
    const items = await Designation.find().sort({ hierarchyLevel: 1, name: 1 });
    res.json({ success: true, message: 'Designations', data: items });
  } catch (error) { next(error); }
}

export async function createDesignation(req, res, next) {
  try {
    requireTopAuthority(req.user);
    const item = await Designation.create(req.body);
    await writeAudit({ actorId: req.user.id, action: 'DESIGNATION_CREATED', resourceType: 'DESIGNATION', resourceId: item.id, ipAddress: req.ip });
    res.status(201).json({ success: true, message: 'Designation created', data: item });
  } catch (error) { next(error); }
}

export async function updateDesignation(req, res, next) {
  try {
    requireTopAuthority(req.user);
    const item = await Designation.findById(req.params.id);
    if (!item) throw new AppError('Designation not found', 404, 'NOT_FOUND');
    if (item.isProtected && ('isActive' in req.body || 'hierarchyLevel' in req.body)) {
      throw new AppError('Protected designation fields cannot be changed', 403, 'PROTECTED_DESIGNATION');
    }
    Object.assign(item, req.body);
    await item.save();
    await writeAudit({ actorId: req.user.id, action: 'DESIGNATION_UPDATED', resourceType: 'DESIGNATION', resourceId: item.id, ipAddress: req.ip });
    res.json({ success: true, message: 'Designation updated', data: item });
  } catch (error) { next(error); }
}

export async function listDepartments(req, res, next) {
  try {
    const items = await Department.find().populate('headUserId', 'fullName employeeId').sort({ name: 1 });
    res.json({ success: true, message: 'Departments', data: items });
  } catch (error) { next(error); }
}

export async function createDepartment(req, res, next) {
  try {
    requireTopAuthority(req.user);
    const item = await Department.create(req.body);
    res.status(201).json({ success: true, message: 'Department created', data: item });
  } catch (error) { next(error); }
}

export async function updateDepartment(req, res, next) {
  try {
    requireTopAuthority(req.user);
    const item = await Department.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!item) throw new AppError('Department not found', 404, 'NOT_FOUND');
    res.json({ success: true, message: 'Department updated', data: item });
  } catch (error) { next(error); }
}

export async function listUsers(req, res, next) {
  try {
    requireTopAuthority(req.user);
    const filter = {};
    if (req.query.status) filter.accountStatus = req.query.status;
    if (req.query.departmentId) filter.departmentId = req.query.departmentId;
    if (req.query.designationId) filter.designationId = req.query.designationId;
    if (req.query.search) {
      const term = String(req.query.search).trim();
      filter.$or = [
        { fullName: { $regex: term, $options: 'i' } },
        { employeeId: { $regex: term, $options: 'i' } }
      ];
    }
    const users = await User.find(filter)
      .populate('designationId')
      .populate('departmentId')
      .populate('reportingManagerIds', 'fullName employeeId');
    res.json({ success: true, message: 'Employees', data: users });
  } catch (error) { next(error); }
}

export async function updateReportingManagers(req, res, next) {
  try {
    requireTopAuthority(req.user);
    const userId = req.params.id;
    const managerIds = req.body.reportingManagerIds || [];
    if (managerIds.includes(userId)) {
      throw new AppError('A user cannot report to themselves', 400, 'CIRCULAR_REPORTING');
    }
    const managers = await User.find({ _id: { $in: managerIds } }).populate('reportingManagerIds');
    if (managers.length !== managerIds.length) {
      throw new AppError('One or more reporting managers are invalid', 400, 'INVALID_MANAGER');
    }
    for (const manager of managers) {
      if (await wouldCreateReportingCycle(userId, manager.id, new Set())) {
        throw new AppError('Circular reporting relationship detected', 400, 'CIRCULAR_REPORTING');
      }
    }
    const user = await User.findByIdAndUpdate(userId, { reportingManagerIds: managerIds }, { new: true });
    if (!user) throw new AppError('Employee not found', 404, 'NOT_FOUND');
    await writeAudit({ actorId: req.user.id, action: 'REPORTING_HIERARCHY_CHANGED', resourceType: 'USER', resourceId: user.id, ipAddress: req.ip, metadata: { reportingManagerIds: managerIds } });
    res.json({ success: true, message: 'Reporting managers updated', data: user });
  } catch (error) { next(error); }
}

async function wouldCreateReportingCycle(startUserId, managerId, visited) {
  if (managerId === startUserId) return true;
  if (visited.has(managerId)) return false;
  visited.add(managerId);
  const manager = await User.findById(managerId).select('reportingManagerIds');
  if (!manager) return false;
  for (const ancestorId of manager.reportingManagerIds) {
    if (await wouldCreateReportingCycle(startUserId, ancestorId.toString(), visited)) return true;
  }
  return false;
}

export async function getHierarchy(req, res, next) {
  try {
    requireTopAuthority(req.user);
    const users = await User.find({ accountStatus: 'ACTIVE' })
      .populate('designationId', 'name code hierarchyLevel')
      .populate('departmentId', 'name code')
      .populate('reportingManagerIds', 'fullName employeeId');
    res.json({ success: true, message: 'Authority hierarchy', data: users });
  } catch (error) { next(error); }
}
