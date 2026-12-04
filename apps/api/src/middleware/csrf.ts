import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import type { RequestHandler } from 'express';
import { env } from '../config/env.js';

const csrfCookieName = 'csrfToken';
const csrfTokenLifetimeMs = 60 * 60 * 1000;

export function createCsrfToken(): string {
  const issuedAt = Date.now().toString(36);
  const nonce = randomBytes(32).toString('base64url');
  const value = `${issuedAt}.${nonce}`;
  const signature = createHmac('sha256', env.JWT_ACCESS_SECRET).update(value).digest('base64url');
  return `${value}.${signature}`;
}

function isValidCsrfToken(token: string): boolean {
  const [issuedAt, nonce, signature, extra] = token.split('.');
  if (!issuedAt || !nonce || !signature || extra) return false;
  const timestamp = Number.parseInt(issuedAt, 36);
  if (!Number.isFinite(timestamp) || Date.now() - timestamp > csrfTokenLifetimeMs || timestamp > Date.now() + 30_000) return false;
  const value = `${issuedAt}.${nonce}`;
  const expected = createHmac('sha256', env.JWT_ACCESS_SECRET).update(value).digest('base64url');
  const actualBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  return actualBuffer.length === expectedBuffer.length && timingSafeEqual(actualBuffer, expectedBuffer);
}

export const csrfCookieOptions = () => ({
  httpOnly: false,
  secure: env.NODE_ENV === 'production',
  sameSite: 'strict' as const,
  path: '/api/v1/auth',
  maxAge: csrfTokenLifetimeMs,
});

export const requireSameOrigin: RequestHandler = (req, res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) { next(); return; }

  const origin = req.get('origin');
  if (!origin || origin !== env.CORS_ORIGIN) {
    res.status(403).json({
      success: false,
      error: { code: 'CSRF_ORIGIN_REJECTED', message: 'Request origin is not allowed.' },
    });
    return;
  }

  const csrfCookie = req.cookies?.csrfToken;
  const submittedToken = req.get('x-csrf-token');
  if (
    !csrfCookie ||
    !submittedToken ||
    submittedToken !== csrfCookie ||
    !isValidCsrfToken(csrfCookie)
  ) {
    res.status(403).json({
      success: false,
      error: { code: 'CSRF_TOKEN_REJECTED', message: 'A valid CSRF token is required.' },
    });
    return;
  }

  next();
};
