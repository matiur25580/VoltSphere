import type { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { Membership } from '../models/membership.model.js';
import { Organization } from '../models/organization.model.js';

declare module 'express-serve-static-core' {
  interface Request {
    tenant?: { organizationId: string; role: string };
  }
}

export async function requireTenant(req: Request, res: Response, next: NextFunction): Promise<void> {
  const organizationId = req.header('x-organization-id') ?? '';
  if (!req.auth) { res.status(401).json({ success: false, error: { code: 'UNAUTHENTICATED', message: 'Authentication is required.' } }); return; }
  if (!mongoose.isValidObjectId(organizationId)) { res.status(400).json({ success: false, error: { code: 'INVALID_ORGANIZATION', message: 'A valid X-Organization-Id is required.' } }); return; }
  try {
    const [membership, organization] = await Promise.all([
      Membership.findOne({ organizationId, userId: req.auth.userId, status: 'active' }).select('role').lean(),
      Organization.findOne({ _id: organizationId, status: 'active' }).select('_id').lean()
    ]);
    if (!membership || !organization) { res.status(404).json({ success: false, error: { code: 'ORGANIZATION_NOT_FOUND', message: 'The organization is unavailable.' } }); return; }
    req.tenant = { organizationId: String(organization._id), role: membership.role };
    next();
  } catch (error) { next(error); }
}
