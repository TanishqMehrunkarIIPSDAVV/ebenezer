import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { RegistrationRequest } from '../models/RegistrationRequest.js';
import { Session } from '../models/Session.js';
import { AuditLog } from '../models/AuditLog.js';
import { AppError } from '../utils/errors.js';
import { signAccessToken } from '../utils/tokens.js';
import { createSession, rotateSession, revokeSession } from '../services/sessionService.js';
import { writeAudit } from '../services/audit.js';

function setRefreshCookie(res, token, expiresAt) {
  res.cookie('edrs_refresh', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    expires: expiresAt,
    path: '/api/v1/auth'
  });
}

export async function login(req, res, next) {
  try {
    const employeeId = req.body.employeeId.toUpperCase();
    const user = await User.findOne({ employeeId }).select('+passwordHash')
      .populate('designationId')
      .populate('departmentId');
    if (!user || !(await bcrypt.compare(req.body.password, user.passwordHash))) {
      await writeAudit({
        action: 'AUTH_LOGIN_FAILED',
        resourceType: 'AUTH',
        outcome: 'FAILURE',
        ipAddress: req.ip,
        metadata: { employeeId }
      });
      throw new AppError('Invalid employee ID or password', 401, 'INVALID_CREDENTIALS');
    }
    if (user.accountStatus === 'PENDING') {
      throw new AppError('Account approval is pending', 403, 'ACCOUNT_PENDING');
    }
    if (user.accountStatus !== 'ACTIVE') {
      throw new AppError('Account is suspended or deactivated', 403, 'ACCOUNT_INACTIVE');
    }
    user.lastLogin = new Date();
    await user.save();
    const { refreshToken, expiresAt } = await createSession(user.id);
    setRefreshCookie(res, refreshToken, expiresAt);
    await writeAudit({
      actorId: user.id,
      action: 'AUTH_LOGIN_SUCCESS',
      resourceType: 'AUTH',
      outcome: 'SUCCESS',
      ipAddress: req.ip
    });
    res.json({
      success: true,
      message: 'Login successful',
      data: {
        accessToken: signAccessToken(user),
        user: {
          id: user.id,
          fullName: user.fullName,
          employeeId: user.employeeId,
          designation: user.designationId,
          department: user.departmentId,
          mustChangePassword: user.mustChangePassword
        }
      }
    });
  } catch (error) {
    next(error);
  }
}

export async function register(req, res, next) {
  try {
    const [existingUser, existingRequest] = await Promise.all([
      User.exists({ $or: [{ employeeId: req.body.employeeId.toUpperCase() }, { email: req.body.email }] }),
      RegistrationRequest.exists({
        status: 'PENDING',
        $or: [
          { 'applicantDetails.employeeId': req.body.employeeId.toUpperCase() },
          { 'applicantDetails.email': req.body.email }
        ]
      })
    ]);
    if (existingUser || existingRequest) {
      throw new AppError('An account or pending request already exists', 409, 'ACCOUNT_EXISTS');
    }
    const passwordHash = await bcrypt.hash(req.body.password, 12);
    const registration = await RegistrationRequest.create({
      applicantDetails: {
        fullName: req.body.fullName,
        employeeId: req.body.employeeId,
        email: req.body.email,
        mobile: req.body.mobile,
        profileImage: req.body.profileImage || null,
        reason: req.body.reason
      },
      passwordHash,
      requestedDesignationId: req.body.requestedDesignationId,
      requestedDepartmentId: req.body.requestedDepartmentId,
      proposedManagerIds: req.body.proposedManagerIds
    });
    await writeAudit({
      action: 'REGISTRATION_REQUEST_CREATED',
      resourceType: 'REGISTRATION_REQUEST',
      resourceId: registration.id,
      outcome: 'SUCCESS',
      ipAddress: req.ip
    });
    res.status(201).json({
      success: true,
      message: 'Registration request submitted',
      data: { id: registration.id, status: registration.status }
    });
  } catch (error) {
    next(error);
  }
}
