import type { NextFunction, Request, Response } from 'express';
import { User } from '../models/user.model.js';
import { verifyAccessToken } from '../services/auth.service.js';

declare module 'express-serve-static-core' {
  interface Request {
    auth?: { userId: string };
  }
}

export async function authenticate(req: Request, res: Response, next: NextFunction): Promise<void> {
  const header = req.header('authorization');
  const token = header?.startsWith('Bearer ') ? header.slice(7) : '';
  const userId = token ? verifyAccessToken(token) : null;
  if (!userId) { res.status(401).json({ success: false, error: { code: 'UNAUTHENTICATED', message: 'A valid access token is required.' } }); return; }
  try {
    const user = await User.findOne({ _id: userId, status: 'active' }).select('_id').lean();
    if (!user) { res.status(401).json({ success: false, error: { code: 'UNAUTHENTICATED', message: 'The account is unavailable.' } }); return; }
    req.auth = { userId: String(user._id) };
    next();
  } catch (error) { next(error); }
}
