import { HttpError } from './errorHandler.js';

const attempts = new Map();

export function loginRateLimit(windowMs = 60_000, maxAttempts = 15) {
  return (req, _res, next) => {
    const key = `${req.ip || 'local'}:${req.body?.phone || ''}`;
    const now = Date.now();
    const record = attempts.get(key) || { count: 0, resetAt: now + windowMs };
    if (now > record.resetAt) {
      record.count = 0;
      record.resetAt = now + windowMs;
    }
    record.count += 1;
    attempts.set(key, record);
    if (record.count > maxAttempts) {
      return next(new HttpError(429, 'Too many login attempts. Please wait a minute.'));
    }
    next();
  };
}
