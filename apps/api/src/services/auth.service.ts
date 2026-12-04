import { randomBytes, createHash } from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
export const hashPassword = (password: string) => bcrypt.hash(password, 12);
export const verifyPassword = (password: string, hash: string) => bcrypt.compare(password, hash);
export const hashRefreshToken = (token: string) => createHash('sha256').update(token).digest('hex');
export function createAccessToken(userId: string): string {
  return jwt.sign({ sub: userId, typ: 'access' }, env.JWT_ACCESS_SECRET, { expiresIn: env.ACCESS_TOKEN_TTL_SECONDS, issuer: 'voltsphere', audience: 'voltsphere-api' });
}
export function verifyAccessToken(token: string): string | null {
  try {
    const payload = jwt.verify(token, env.JWT_ACCESS_SECRET, { issuer: 'voltsphere', audience: 'voltsphere-api' });
    if (typeof payload === 'string' || payload.typ !== 'access' || typeof payload.sub !== 'string') return null;
    return payload.sub;
  } catch { return null; }
}
export function createRefreshToken(): string { return randomBytes(48).toString('base64url'); }
export function createSessionFamilyId(): string { return randomBytes(18).toString('hex'); }
