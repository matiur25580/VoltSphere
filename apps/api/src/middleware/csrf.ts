import type { RequestHandler } from 'express';
import { env } from '../config/env.js';

/**
 * Refresh tokens are carried in an HttpOnly cookie, so browser requests that
 * consume or issue that cookie must prove they originated from our UI.
 */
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
  next();
};
