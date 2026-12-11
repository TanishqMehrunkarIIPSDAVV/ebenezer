import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { login, register } from '../controllers/authController.js';
import { validate } from '../middleware/validate.js';
import { loginSchema, registerSchema } from '../validators/auth.js';
import { requireAuth } from '../middleware/auth.js';
import { signAccessToken } from '../utils/tokens.js';
import { rotateSession, revokeSession } from '../services/sessionService.js';
import { AppError } from '../utils/errors.js';
import { writeAudit } from '../services/audit.js';
import { requireCsrf } from '../middleware/csrf.js';
import { User } from '../models/User.js';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { PasswordReset } from '../models/PasswordReset.js';
import { hashToken } from '../utils/tokens.js';
import { Session } from '../models/Session.js';

const router = Router();
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false
});

router.post('/login', loginLimiter, validate(loginSchema), login);
router.post('/register', validate(registerSchema), register);
router.get('/me', requireAuth, (req, res) => {
  res.json({
    success: true,
    message: 'Current user',
    data: {
      id: req.user.id,
      fullName: req.user.fullName,
      employeeId: req.user.employeeId,
      email: req.user.email,
      designation: req.user.designationId,
      department: req.user.departmentId,
      mustChangePassword: req.user.mustChangePassword
    }
  });
});
router.post('/refresh', requireCsrf, async (req, res, next) => {
  try {
    const rotated = await rotateSession(req.body?.refreshToken, req.cookies?.edrs_refresh);
    const user = await User.findById(rotated.userId)
      .populate('designationId')
      .populate('departmentId');
    if (!user || user.accountStatus !== 'ACTIVE') {
      throw new AppError('Account is not active', 401, 'ACCOUNT_INACTIVE');
    }
    res.cookie('edrs_refresh', rotated.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      expires: rotated.expiresAt,
      path: '/api/v1/auth'
    });
    res.json({
      success: true,
      message: 'Session refreshed',
      data: {
        accessToken: signAccessToken(user),
        expiresAt: rotated.expiresAt
      }
    });
  } catch (error) {
    next(error);
  }
});
router.post('/logout', requireCsrf, async (req, res, next) => {
  try {
    await revokeSession(req.cookies?.edrs_refresh);
    res.clearCookie('edrs_refresh', { path: '/api/v1/auth' });
    res.json({ success: true, message: 'Logged out', data: {} });
  } catch (error) {
    next(error);
  }
});

router.post('/forgot-password', async (req, res, next) => {
  try {
    const employeeId = String(req.body.employeeId || '').toUpperCase();
    const user = await User.findOne({ employeeId });
    if (user) {
      const token = crypto.randomBytes(32).toString('base64url');
      await PasswordReset.create({
        userId: user.id,
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + 30 * 60 * 1000)
      });
      await writeAudit({
        actorId: user.id,
        action: 'PASSWORD_RESET_REQUESTED',
        resourceType: 'USER',
        resourceId: user.id,
        ipAddress: req.ip
      });
    }
    res.json({
      success: true,
      message: 'If the account exists, password reset instructions are available',
      data: {}
    });
  } catch (error) {
    next(error);
  }
});

router.post('/reset-password', async (req, res, next) => {
  try {
    const token = req.body.token;
    const password = req.body.password;
    if (!token || typeof password !== 'string' || password.length < 10) {
      throw new AppError('Valid reset token and password are required', 400, 'VALIDATION_ERROR');
    }
    const reset = await PasswordReset.findOne({
      tokenHash: hashToken(token),
      usedAt: null,
      expiresAt: { $gt: new Date() }
    });
    if (!reset) throw new AppError('Reset token is invalid or expired', 400, 'RESET_TOKEN_INVALID');
    const passwordHash = await bcrypt.hash(password, 12);
    await User.findByIdAndUpdate(reset.userId, {
      passwordHash,
      mustChangePassword: false
    });
    reset.usedAt = new Date();
    await reset.save();
    await Session.updateMany({ userId: reset.userId, revokedAt: null }, { revokedAt: new Date() });
    await writeAudit({
      actorId: reset.userId,
      action: 'PASSWORD_RESET_COMPLETED',
      resourceType: 'USER',
      resourceId: reset.userId,
      ipAddress: req.ip
    });
    res.json({ success: true, message: 'Password reset successfully', data: {} });
  } catch (error) {
    next(error);
  }
});

router.patch('/change-password', requireCsrf, requireAuth, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (typeof newPassword !== 'string' || newPassword.length < 10) {
      throw new AppError('New password must contain at least 10 characters', 400, 'VALIDATION_ERROR');
    }
    const user = await User.findById(req.user.id).select('+passwordHash');
    if (!user || !(await bcrypt.compare(currentPassword || '', user.passwordHash))) {
      throw new AppError('Current password is incorrect', 400, 'INVALID_PASSWORD');
    }
    user.passwordHash = await bcrypt.hash(newPassword, 12);
    user.mustChangePassword = false;
    await user.save();
    await Session.updateMany({ userId: user.id, revokedAt: null }, { revokedAt: new Date() });
    await writeAudit({
      actorId: user.id,
      action: 'PASSWORD_CHANGED',
      resourceType: 'USER',
      resourceId: user.id,
      ipAddress: req.ip
    });
    res.json({ success: true, message: 'Password changed', data: {} });
  } catch (error) {
    next(error);
  }
});

export default router;
