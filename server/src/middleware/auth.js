import { AppError } from '../utils/errors.js';
import { verifyAccessToken } from '../utils/tokens.js';
import { User } from '../models/User.js';

export async function requireAuth(req, res, next) {
  try {
    const header = req.get('authorization');
    if (!header?.startsWith('Bearer ')) {
      throw new AppError('Authentication required', 401, 'UNAUTHENTICATED');
    }
    const payload = verifyAccessToken(header.slice(7));
    const user = await User.findById(payload.sub)
      .populate('designationId')
      .populate('departmentId');
    if (!user || user.accountStatus !== 'ACTIVE') {
      throw new AppError('Account is not active', 401, 'ACCOUNT_INACTIVE');
    }
    req.user = user;
    next();
  } catch (error) {
    next(error instanceof AppError
      ? error
      : new AppError('Invalid or expired access token', 401, 'INVALID_TOKEN'));
  }
}
