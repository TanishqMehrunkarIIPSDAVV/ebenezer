import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { Session } from '../models/Session.js';
import { createRefreshToken, hashToken } from '../utils/tokens.js';
import { AppError } from '../utils/errors.js';

function expiryFrom(value) {
  return new Date(Date.now() + (value.endsWith('d')
    ? Number(value.slice(0, -1)) * 86400000
    : value.endsWith('h')
      ? Number(value.slice(0, -1)) * 3600000
      : value.endsWith('m')
        ? Number(value.slice(0, -1)) * 60000
        : 900000));
}

export async function createSession(userId) {
  const refreshToken = createRefreshToken();
  const expiresAt = expiryFrom(env.JWT_REFRESH_EXPIRY);
  await Session.create({
    userId,
    refreshTokenHash: hashToken(refreshToken),
    expiresAt
  });
  return { refreshToken, expiresAt, userId };
}

export async function rotateSession(refreshToken, cookieToken) {
  const token = refreshToken || cookieToken;
  if (!token) throw new AppError('Refresh session required', 401, 'REFRESH_REQUIRED');
  const oldHash = hashToken(token);
  const existing = await Session.findOne({
    refreshTokenHash: oldHash,
    revokedAt: null,
    expiresAt: { $gt: new Date() }
  });
  if (!existing) throw new AppError('Refresh session is invalid', 401, 'REFRESH_INVALID');
  existing.revokedAt = new Date();
  await existing.save();
  return createSession(existing.userId);
}

export async function revokeSession(refreshToken) {
  if (!refreshToken) return;
  await Session.updateOne(
    { refreshTokenHash: hashToken(refreshToken), revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );
}
