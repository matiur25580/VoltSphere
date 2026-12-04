import { Router } from 'express';
import mongoose from 'mongoose';
import type { Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import type { Types } from 'mongoose';
import { User } from '../models/user.model.js';
import { RefreshSession } from '../models/refresh-session.model.js';
import { Membership } from '../models/membership.model.js';
import '../models/organization.model.js';
import { env } from '../config/env.js';
import { authenticate } from '../middleware/authenticate.js';
import { createCsrfToken, csrfCookieOptions } from '../middleware/csrf.js';
import { hashPassword, verifyPassword, createAccessToken, createRefreshToken, createSessionFamilyId, hashRefreshToken } from '../services/auth.service.js';
import { registerSchema, loginSchema } from './auth.schemas.js';

export const authRouter = Router();
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 12, standardHeaders: true, legacyHeaders: false });
const cookieName = 'vs_refresh';
authRouter.get('/csrf', (_req, res) => {
  const csrfToken = createCsrfToken();
  res.cookie('csrfToken', csrfToken, csrfCookieOptions());
  res.status(200).json({ success: true, data: { csrfToken } });
});
const cookieOptions = () => ({ httpOnly: true, secure: env.NODE_ENV === 'production', sameSite: 'strict' as const, path: '/api/v1/auth', maxAge: env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000 });
const clearRefreshCookie = (res: Response) => res.clearCookie(cookieName, { httpOnly: true, secure: env.NODE_ENV === 'production', sameSite: 'strict', path: '/api/v1/auth' });
const sessionMetadata = (req: Request) => ({ userAgent: String(req.get('user-agent') ?? '').slice(0, 300), ipAddress: String(req.ip ?? '').slice(0, 80) });
const issue = async (user: { _id: Types.ObjectId; name: string; email: string }, req: Request, res: Response, familyId = createSessionFamilyId()) => {
  const refreshToken = createRefreshToken();
  await RefreshSession.create({ userId: user._id, familyId, tokenHash: hashRefreshToken(refreshToken), expiresAt: new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 86_400_000), ...sessionMetadata(req) });
  res.cookie(cookieName, refreshToken, cookieOptions());
  return { user: { id: String(user._id), name: user.name, email: user.email }, accessToken: createAccessToken(String(user._id)) };
};

authRouter.post('/register', limiter, async (req, res, next) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Use a valid email, name and password of at least 12 characters containing letters and numbers.' } }); return; }
  try {
    const passwordHash = await hashPassword(parsed.data.password);
    const user = await User.create({ name: parsed.data.name, email: parsed.data.email, passwordHash });
    const data = await issue(user, req, res);
    res.status(201).json({ success: true, data });
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 11000) { res.status(409).json({ success: false, error: { code: 'EMAIL_EXISTS', message: 'An account with this email already exists.' } }); return; }
    next(error);
  }
});
authRouter.post('/login', limiter, async (req, res, next) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'A valid email and password are required.' } }); return; }
  try {
    const user = await User.findOne(mongoose.sanitizeFilter({ email: parsed.data.email, status: 'active' })).select('+passwordHash name email');
    if (!user || !(await verifyPassword(parsed.data.password, user.passwordHash))) { res.status(401).json({ success: false, error: { code: 'INVALID_CREDENTIALS', message: 'Email or password is incorrect.' } }); return; }
    const data = await issue(user, req, res);
    res.status(200).json({ success: true, data });
  } catch (error) { next(error); }
});
authRouter.post('/refresh', limiter, async (req, res, next) => {
  const raw = req.cookies?.[cookieName];
  if (!raw || typeof raw !== 'string') { res.status(401).json({ success: false, error: { code: 'REFRESH_REQUIRED', message: 'Sign in to continue.' } }); return; }
  try {
    const session = await RefreshSession.findOne({ tokenHash: hashRefreshToken(raw) }).select('+tokenHash');
    if (!session) { clearRefreshCookie(res); res.status(401).json({ success: false, error: { code: 'INVALID_REFRESH', message: 'The refresh session is invalid.' } }); return; }
    if (session.revokedAt) {
      await RefreshSession.updateMany({ familyId: session.familyId, revokedAt: null }, { $set: { revokedAt: new Date() } });
      clearRefreshCookie(res); res.status(401).json({ success: false, error: { code: 'REFRESH_REUSE_DETECTED', message: 'This session was already rotated. Sign in again.' } }); return;
    }
    const now = new Date();
    if (session.expiresAt <= now) { session.revokedAt = now; await session.save(); clearRefreshCookie(res); res.status(401).json({ success: false, error: { code: 'REFRESH_EXPIRED', message: 'The refresh session has expired.' } }); return; }
    const user = await User.findOne({ _id: session.userId, status: 'active' }).select('_id name email');
    if (!user) { await RefreshSession.updateMany({ familyId: session.familyId, revokedAt: null }, { $set: { revokedAt: now } }); clearRefreshCookie(res); res.status(401).json({ success: false, error: { code: 'ACCOUNT_UNAVAILABLE', message: 'The account is unavailable.' } }); return; }
    const nextToken = createRefreshToken(), nextHash = hashRefreshToken(nextToken);
    const claimed = await RefreshSession.findOneAndUpdate({ _id: session._id, revokedAt: null, expiresAt: { $gt: now } }, { $set: { revokedAt: now, lastUsedAt: now, replacedByTokenHash: nextHash } }, { new: true });
    if (!claimed) { await RefreshSession.updateMany({ familyId: session.familyId, revokedAt: null }, { $set: { revokedAt: now } }); clearRefreshCookie(res); res.status(401).json({ success: false, error: { code: 'REFRESH_REUSE_DETECTED', message: 'Refresh token rotation could not be completed. Sign in again.' } }); return; }
    await RefreshSession.create({ userId: user._id, familyId: session.familyId, tokenHash: nextHash, expiresAt: new Date(now.getTime() + env.REFRESH_TOKEN_TTL_DAYS * 86_400_000), ...sessionMetadata(req) });
    res.cookie(cookieName, nextToken, cookieOptions());
    res.status(200).json({ success: true, data: { user: { id: String(user._id), name: user.name, email: user.email }, accessToken: createAccessToken(String(user._id)) } });
  } catch (error) { next(error); }
});
authRouter.post('/logout', async (req, res, next) => {
  try {
    const raw = req.cookies?.[cookieName];
    if (typeof raw === 'string' && raw) await RefreshSession.updateOne({ tokenHash: hashRefreshToken(raw), revokedAt: null }, { $set: { revokedAt: new Date() } });
    clearRefreshCookie(res); res.status(200).json({ success: true, data: { loggedOut: true } });
  } catch (error) { next(error); }
});
authRouter.get('/me', authenticate, async (req, res, next) => {
  try {
    const user = await User.findById(req.auth!.userId).select('_id name email status').lean();
    const memberships = await Membership.find({ userId: req.auth!.userId, status: 'active' }).populate('organizationId', 'name slug status').lean();
    const organizations = memberships.flatMap(item => {
      const org = item.organizationId as unknown as { _id: Types.ObjectId; name: string; slug: string; status: string } | null;
      return org?.status === 'active' ? [{ id: String(org._id), name: org.name, slug: org.slug, role: item.role }] : [];
    });
    res.status(200).json({ success: true, data: { user: user ? { id: String(user._id), name: user.name, email: user.email } : null, organizations } });
  } catch (error) { next(error); }
});
