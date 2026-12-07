import { User } from '../models/User.js';
import { HttpError } from '../middleware/errorHandler.js';
import { hashPassword, verifyPassword, signToken } from '../utils/crypto.js';

export async function registerUser({ name, phone, password, role = 'farmer', district = 'Pune', id_type = 'voter', id_last4, fpo_id, language = 'mr' }) {
  if (!name || !phone || !password) throw new HttpError(400, 'Name, phone and password are required');
  if (!/^\d{10}$/.test(String(phone))) throw new HttpError(400, 'Phone must be 10 digits');
  if (String(password).length < 6) throw new HttpError(400, 'Password must be at least 6 characters');
  if (!['farmer', 'owner'].includes(role)) throw new HttpError(400, 'Invalid role');
  if (id_last4 && !/^\d{4}$/.test(String(id_last4))) throw new HttpError(400, 'ID last 4 digits must be 4 numbers');

  const exists = await User.findOne({ phone: String(phone) });
  if (exists) throw new HttpError(409, 'Phone number already registered');

  const user = await User.create({
    name,
    phone: String(phone),
    password_hash: hashPassword(password),
    role,
    district,
    id_type,
    id_last4: id_last4 || '',
    fpo_id: fpo_id || null,
    verified: 0,
    language,
  });

  const token = signToken({ sub: user.id, role: user.role });
  return { token, user: user.toJSON() };
}

export async function loginUser({ phone, password }) {
  if (!phone || !password) throw new HttpError(400, 'Phone and password are required');
  const user = await User.findOne({ phone: String(phone) });
  if (!user || !verifyPassword(password, user.password_hash)) {
    throw new HttpError(401, 'Invalid phone or password');
  }
  const token = signToken({ sub: user.id, role: user.role });
  return { token, user: user.toJSON() };
}

export async function updateUserLanguage(user, language) {
  if (!['en', 'hi', 'mr'].includes(language)) throw new HttpError(400, 'Unsupported language');
  user.language = language;
  await user.save();
  return { ok: true, language };
}
