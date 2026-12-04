import { Router } from 'express';
import { Types, type ClientSession } from 'mongoose';
import type { Request } from 'express';
import mongoose from 'mongoose';
import { authenticate } from '../middleware/authenticate.js';
import { requireTenant } from '../middleware/tenant.js';
import { authorizeRoles } from '../middleware/authorize-roles.js';
import { User } from '../models/user.model.js';
import { Organization } from '../models/organization.model.js';
import { Membership } from '../models/membership.model.js';
import { AuditEvent } from '../models/audit-event.model.js';
import { createOrganizationSchema, addMemberSchema, updateMemberSchema } from './auth.schemas.js';

export const organizationRouter = Router();
organizationRouter.use(authenticate);

const actor = (req: Request) => new Types.ObjectId(req.auth!.userId);
const slugBase = (name: string) => name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48);
const duplicate = (error: unknown) => typeof error === 'object' && error !== null && 'code' in error && error.code === 11000;

async function writeAudit(session: ClientSession, organizationId: Types.ObjectId, actorUserId: Types.ObjectId, action: string, targetType: string, targetId: string | null, metadata: Record<string, unknown> = {}) {
  await AuditEvent.create([{ organizationId, actorUserId, action, targetType, targetId, metadata }], { session });
}

async function inTransaction<T>(work: (session: ClientSession) => Promise<T>): Promise<T> {
  const session = await mongoose.startSession();
  try {
    let result!: T;
    await session.withTransaction(async () => { result = await work(session); });
    return result;
  } finally {
    await session.endSession();
  }
}

organizationRouter.get('/', async (req, res, next) => {
  try {
    const memberships = await Membership.find({ userId: req.auth!.userId, status: 'active' }).populate('organizationId', 'name slug status').lean();
    const data = memberships.flatMap(item => {
      const org = item.organizationId as unknown as { _id: Types.ObjectId; name: string; slug: string; status: string } | null;
      return org?.status === 'active' ? [{ id: String(org._id), name: org.name, slug: org.slug, role: item.role }] : [];
    });
    res.status(200).json({ success: true, data });
  } catch (error) { next(error); }
});

organizationRouter.post('/', async (req, res, next) => {
  const parsed = createOrganizationSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Organization name must contain 2–140 characters.' } });
    return;
  }
  try {
    const data = await inTransaction(async session => {
      const base = slugBase(parsed.data.name) || 'organization';
      let slug = base;
      let suffix = 1;
      while (await Organization.exists(mongoose.sanitizeFilter({ slug })).session(session)) slug = base + '-' + suffix++;
      const [organization] = await Organization.create([{ name: parsed.data.name, slug, createdBy: actor(req) }], { session });
      if (!organization) throw new Error('Organization creation did not return a document.');
      await Membership.create([{ organizationId: organization._id, userId: actor(req), role: 'owner', status: 'active' }], { session });
      await writeAudit(session, organization._id, actor(req), 'organization.created', 'organization', String(organization._id), { slug });
      return { id: String(organization._id), name: organization.name, slug, role: 'owner' };
    });
    res.status(201).json({ success: true, data });
  } catch (error) {
    if (duplicate(error)) {
      res.status(409).json({ success: false, error: { code: 'ORGANIZATION_CONFLICT', message: 'Organization identifier already exists.' } });
      return;
    }
    next(error);
  }
});

organizationRouter.get('/current', requireTenant, async (req, res, next) => {
  try {
    const organization = await Organization.findById(req.tenant!.organizationId).select('_id name slug status').lean();
    res.status(200).json({ success: true, data: { ...organization, role: req.tenant!.role } });
  } catch (error) { next(error); }
});

organizationRouter.get('/current/members', requireTenant, async (req, res, next) => {
  try {
    const members = await Membership.find({ organizationId: req.tenant!.organizationId, status: 'active' }).populate('userId', 'name email').sort({ createdAt: 1 }).lean();
    res.status(200).json({ success: true, data: members.flatMap(item => {
      const user = item.userId as unknown as { _id: Types.ObjectId; name: string; email: string } | null;
      return user ? [{ id: String(item._id), user: { id: String(user._id), name: user.name, email: user.email }, role: item.role }] : [];
    }) });
  } catch (error) { next(error); }
});

organizationRouter.post('/current/members', requireTenant, authorizeRoles('owner', 'admin'), async (req, res, next) => {
  const parsed = addMemberSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'A valid existing account and role are required.' } });
    return;
  }
  if (parsed.data.role === 'admin' && req.tenant!.role !== 'owner') {
    res.status(403).json({ success: false, error: { code: 'ROLE_GRANT_DENIED', message: 'Only an owner can grant admin access.' } });
    return;
  }
  try {
    const data = await inTransaction(async session => {
      const organizationId = new Types.ObjectId(req.tenant!.organizationId);
      const user = await User.findOne(mongoose.sanitizeFilter({ email: parsed.data.email, status: 'active' })).select('_id name email').session(session).lean();
      if (!user) throw Object.assign(new Error('The user must register before being added.'), { statusCode: 404, code: 'USER_NOT_FOUND' });
      const existing = await Membership.findOne({ organizationId, userId: user._id }).session(session);
      if (existing && existing.status !== 'removed') throw Object.assign(new Error('User already has an active or suspended membership.'), { statusCode: 409, code: 'MEMBERSHIP_EXISTS' });
      const membership = existing ?? new Membership({ organizationId, userId: user._id });
      membership.role = parsed.data.role;
      membership.status = 'active';
      await membership.save({ session });
      await writeAudit(session, organizationId, actor(req), existing ? 'membership.reactivated' : 'membership.created', 'membership', String(membership._id), { role: membership.role, memberUserId: String(user._id) });
      return { id: String(membership._id), user: { id: String(user._id), name: user.name, email: user.email }, role: membership.role, reactivated: Boolean(existing) };
    });
    const { reactivated, ...responseData } = data;
    res.status(reactivated ? 200 : 201).json({ success: true, data: responseData });
  } catch (error) {
    if (duplicate(error)) {
      res.status(409).json({ success: false, error: { code: 'MEMBERSHIP_EXISTS', message: 'User is already a member.' } });
      return;
    }
    if (typeof error === 'object' && error !== null && 'statusCode' in error) {
      const value = error as Error & { statusCode: number; code: string };
      res.status(value.statusCode).json({ success: false, error: { code: value.code, message: value.message } });
      return;
    }
    next(error);
  }
});

organizationRouter.patch('/current/members/:membershipId', requireTenant, authorizeRoles('owner', 'admin'), async (req, res, next) => {
  const membershipId = String(req.params.membershipId ?? '');
  const parsed = updateMemberSchema.safeParse(req.body);
  if (!Types.ObjectId.isValid(membershipId) || !parsed.success) {
    res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'A valid membership and role are required.' } });
    return;
  }
  if (parsed.data.role === 'admin' && req.tenant!.role !== 'owner') {
    res.status(403).json({ success: false, error: { code: 'ROLE_GRANT_DENIED', message: 'Only an owner can grant admin access.' } });
    return;
  }
  try {
    await inTransaction(async session => {
      const organizationId = new Types.ObjectId(req.tenant!.organizationId);
      const membership = await Membership.findOne({ _id: membershipId, organizationId, status: 'active' }).session(session);
      if (!membership) throw Object.assign(new Error('Membership not found.'), { statusCode: 404, code: 'MEMBERSHIP_NOT_FOUND' });
      if (membership.role === 'owner') throw Object.assign(new Error('Owner role cannot be changed in this milestone.'), { statusCode: 409, code: 'OWNER_PROTECTED' });
      const previousRole = membership.role;
      membership.role = parsed.data.role;
      await membership.save({ session });
      await writeAudit(session, organizationId, actor(req), 'membership.role_changed', 'membership', membershipId, { previousRole, role: membership.role });
    });
    res.status(200).json({ success: true, data: { id: membershipId, role: parsed.data.role } });
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'statusCode' in error) {
      const value = error as Error & { statusCode: number; code: string };
      res.status(value.statusCode).json({ success: false, error: { code: value.code, message: value.message } });
      return;
    }
    next(error);
  }
});

organizationRouter.delete('/current/members/:membershipId', requireTenant, authorizeRoles('owner', 'admin'), async (req, res, next) => {
  const membershipId = String(req.params.membershipId ?? '');
  if (!Types.ObjectId.isValid(membershipId)) {
    res.status(400).json({ success: false, error: { code: 'INVALID_MEMBERSHIP_ID', message: 'Membership identifier is invalid.' } });
    return;
  }
  try {
    await inTransaction(async session => {
      const organizationId = new Types.ObjectId(req.tenant!.organizationId);
      const membership = await Membership.findOne({ _id: membershipId, organizationId, status: 'active' }).session(session);
      if (!membership) throw Object.assign(new Error('Membership not found.'), { statusCode: 404, code: 'MEMBERSHIP_NOT_FOUND' });
      if (membership.role === 'owner') throw Object.assign(new Error('Owner cannot be removed without an ownership transfer workflow.'), { statusCode: 409, code: 'OWNER_PROTECTED' });
      membership.status = 'removed';
      await membership.save({ session });
      await writeAudit(session, organizationId, actor(req), 'membership.removed', 'membership', membershipId, { userId: String(membership.userId), role: membership.role });
    });
    res.status(200).json({ success: true, data: { removed: true } });
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'statusCode' in error) {
      const value = error as Error & { statusCode: number; code: string };
      res.status(value.statusCode).json({ success: false, error: { code: value.code, message: value.message } });
      return;
    }
    next(error);
  }
});
