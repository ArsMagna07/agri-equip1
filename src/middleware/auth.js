import { User } from '../models/User.js';
import { verifyToken } from '../utils/crypto.js';
import { HttpError } from './errorHandler.js';

export async function requireAuth(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    if (!token) throw new HttpError(401, 'Authentication required');
    const payload = verifyToken(token);
    if (!payload?.sub) throw new HttpError(401, 'Invalid or expired token');
    const user = await User.findById(payload.sub);
    if (!user) throw new HttpError(401, 'User not found');
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

export function requireVerified(req, _res, next) {
  if (!req.user) return next(new HttpError(401, 'Authentication required'));
  if (req.user.verified !== 1) {
    return next(new HttpError(403, 'Account pending admin ID verification'));
  }
  next();
}

export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) return next(new HttpError(401, 'Authentication required'));
    if (!roles.includes(req.user.role)) {
      return next(new HttpError(403, 'Forbidden'));
    }
    next();
  };
}
