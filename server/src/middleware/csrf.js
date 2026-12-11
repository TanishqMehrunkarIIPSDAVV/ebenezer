import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';

export function issueCsrfToken(req, res, next) {
  if (!req.cookies?.[env.CSRF_COOKIE_NAME]) {
    const token = crypto.randomBytes(32).toString('base64url');
    res.cookie(env.CSRF_COOKIE_NAME, token, {
      httpOnly: false,
      sameSite: 'strict',
      secure: env.NODE_ENV === 'production',
      path: '/'
    });
  }
  next();
}

export function requireCsrf(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const cookie = req.cookies?.[env.CSRF_COOKIE_NAME];
  const header = req.get(env.CSRF_HEADER_NAME);
  if (!cookie || !header || cookie.length !== header.length || !crypto.timingSafeEqual(
    Buffer.from(cookie),
    Buffer.from(header)
  )) {
    return next(new AppError('Invalid CSRF token', 403, 'CSRF_INVALID'));
  }
  next();
}
