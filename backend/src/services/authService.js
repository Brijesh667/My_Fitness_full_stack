import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { AppError, conflict } from '../utils/appError.js';

const BCRYPT_COST = 10;
const COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export function normalizePhone(value) {
  return String(value ?? '')
    .trim()
    .replace(/[\s-]/g, '');
}

export function signToken(user) {
  return jwt.sign({ sub: user._id.toString() }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN
  });
}

export function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.COOKIE_SECURE,
    maxAge: COOKIE_MAX_AGE_MS,
    path: '/'
  };
}

export async function signup({ name, gender, email, phone, password }) {
  const normalizedEmail = email?.trim().toLowerCase();
  const normalizedPhone = phone ? normalizePhone(phone) : undefined;

  const or = [];
  if (normalizedEmail) or.push({ email: normalizedEmail });
  if (normalizedPhone) or.push({ phone: normalizedPhone });

  const existing = or.length ? await User.findOne({ $or: or }) : null;
  if (existing) {
    const field = normalizedEmail && existing.email === normalizedEmail ? 'email' : 'phone';
    throw conflict('EMAIL_TAKEN', `This ${field} is already in use`);
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
  const user = await User.create({
    name,
    gender: gender ?? 'prefer_not_to_say',
    ...(normalizedEmail ? { email: normalizedEmail } : {}),
    ...(normalizedPhone ? { phone: normalizedPhone } : {}),
    passwordHash
  });
  return user;
}

export const invalidCredentials = () =>
  new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect');

export async function login({ identifier, email, password }) {
  const raw = String(identifier ?? email ?? '').trim();
  const normalizedPhone = normalizePhone(raw);
  const user = await User.findOne({
    $or: [{ email: raw.toLowerCase() }, { phone: normalizedPhone }]
  }).select('+passwordHash');
  if (!user) throw invalidCredentials();

  const matches = await bcrypt.compare(password, user.passwordHash);
  if (!matches) throw invalidCredentials();
  return user;
}
