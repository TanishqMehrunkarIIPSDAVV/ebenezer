import mongoose from 'mongoose';
import { RegistrationRequest } from '../models/RegistrationRequest.js';
import { User } from '../models/User.js';
import { Designation } from '../models/Designation.js';
import { AppError } from '../utils/errors.js';
import { writeAudit } from '../services/audit.js';

function requireTopAuthority(user) {
  const code = user.designationId?.code;
  if (code !== 'DIRECTOR' && code !== 'PRINCIPAL') {
    throw new AppError('Only Director or Principal may review registration requests', 403, 'FORBIDDEN');
  }
}

export async function listRegistrations(req, res, next) {
  try {
    requireTopAuthority(req.user);
    const status = req.query.status;
    const filter = status ? { status } : {};
    const requests = await RegistrationRequest.find(filter)
      .sort({ createdAt: -1 })
      .populate('requestedDesignationId')
      .populate('requestedDepartmentId')
      .populate('proposedManagerIds');
    res.json({ success: true, message: 'Registration requests', data: requests });
  } catch (error) {
    next(error);
  }
}

export async function approveRegistration(req, res, next) {
  const session = await mongoose.startSession();
  try {
    requireTopAuthority(req.user);
    const { designationId, departmentId, reportingManagerIds = [], remarks = '' } = req.body;
    if (!designationId || !departmentId) {
      throw new AppError('Designation and department are required', 400, 'VALIDATION_ERROR');
    }
    let createdUser;
    await session.withTransaction(async () => {
      const registration = await RegistrationRequest.findOne({
        _id: req.params.id,
        status: 'PENDING'
      }).session(session);
      if (!registration) throw new AppError('Registration request is not pending', 409, 'REQUEST_NOT_PENDING');

      const protectedDesignation = await Designation.findOne({
        _id: designationId,
        code: { $in: ['DIRECTOR', 'PRINCIPAL'] }
      }).session(session);
      if (protectedDesignation) {
        throw new AppError('Public registration cannot create Director or Principal accounts', 403, 'PROTECTED_DESIGNATION');
      }

      const conflicts = await User.exists({
        $or: [
          { employeeId: registration.applicantDetails.employeeId },
          { email: registration.applicantDetails.email }
        ]
      }).session(session);
      if (conflicts) throw new AppError('Employee ID or email already exists', 409, 'ACCOUNT_EXISTS');

      registration.status = 'APPROVED';
      registration.reviewedBy = req.user.id;
      registration.reviewedAt = new Date();
      registration.reviewRemarks = remarks;
      await registration.save({ session });

      [createdUser] = await User.create([{
        fullName: registration.applicantDetails.fullName,
        employeeId: registration.applicantDetails.employeeId,
        email: registration.applicantDetails.email,
        mobile: registration.applicantDetails.mobile,
        passwordHash: registration.passwordHash,
        designationId,
        departmentId,
        reportingManagerIds,
        profileImage: registration.applicantDetails.profileImage,
        accountStatus: 'ACTIVE',
        mustChangePassword: true,
        approvedBy: req.user.id,
        approvedAt: new Date()
      }], { session });
    });
    await writeAudit({
      actorId: req.user.id,
      action: 'REGISTRATION_APPROVED',
      resourceType: 'REGISTRATION_REQUEST',
      resourceId: req.params.id,
      outcome: 'SUCCESS',
      ipAddress: req.ip,
      metadata: { userId: createdUser?.id }
    });
    res.json({
      success: true,
      message: 'Registration approved',
      data: { userId: createdUser?.id, status: 'APPROVED' }
    });
  } catch (error) {
    next(error);
  } finally {
    await session.endSession();
  }
}

export async function rejectRegistration(req, res, next) {
  try {
    requireTopAuthority(req.user);
    const registration = await RegistrationRequest.findOne({
      _id: req.params.id,
      status: 'PENDING'
    });
    if (!registration) throw new AppError('Registration request is not pending', 409, 'REQUEST_NOT_PENDING');
    registration.status = 'REJECTED';
    registration.reviewedBy = req.user.id;
    registration.reviewedAt = new Date();
    registration.reviewRemarks = req.body.remarks || '';
    await registration.save();
    await writeAudit({
      actorId: req.user.id,
      action: 'REGISTRATION_REJECTED',
      resourceType: 'REGISTRATION_REQUEST',
      resourceId: registration.id,
      outcome: 'SUCCESS',
      ipAddress: req.ip
    });
    res.json({ success: true, message: 'Registration rejected', data: { status: 'REJECTED' } });
  } catch (error) {
    next(error);
  }
}
