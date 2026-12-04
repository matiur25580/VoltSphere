import { Router } from 'express';
import type { Request } from 'express';
import mongoose, { Types } from 'mongoose';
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
const audit = (organizationId: Types.ObjectId, actorUserId: Types.ObjectId, action: string, targetType: string, targetId: string | null, metadata: Record<string, unknown> = {}) => AuditEvent.create({ organizationId, actorUserId, action, targetType, targetId, metadata });
const duplicate = (error: unknown) => typeof error === 'object' && error !== null && 'code' in error && error.code === 11000;
organizationRouter.get('/', async (req, res, next) => {
  try {
    const memberships = await Membership.find({ userId: req.auth!.userId, status: 'active' }).populate('organizationId', 'name slug status').lean();
    const data = memberships.flatMap(item => { const org = item.organizationId as unknown as { _id: Types.ObjectId; name: string; slug: string; status: string } | null; return org?.status === 'active' ? [{ id: String(org._id), name: org.name, slug: org.slug, role: item.role }] : []; });
    res.status(200).json({ success: true, data });
  } catch (error) { next(error); }
});
organizationRouter.post('/', async (req, res, next) => {
  const parsed = createOrganizationSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Organization name must contain 2–140 characters.' } }); return; }
  let orgId: Types.ObjectId | undefined;
  try {
    const base = slugBase(parsed.data.name) || 'organization'; let slug = base; let suffix = 1;
    while (await Organization.exists(mongoose.sanitizeFilter({ slug }))) slug = base + '-' + suffix++;
    const organization = await Organization.create({ name: parsed.data.name, slug, createdBy: actor(req) }); orgId = organization._id;
    await Membership.create({ organizationId: organization._id, userId: actor(req), role: 'owner', status: 'active' });
    await audit(organization._id, actor(req), 'organization.created', 'organization', String(organization._id), { slug });
    res.status(201).json({ success: true, data: { id: String(organization._id), name: organization.name, slug, role: 'owner' } });
  } catch (error) {
    if (orgId) await Promise.all([Membership.deleteMany({ organizationId: orgId }), Organization.deleteOne({ _id: orgId })]).catch(() => undefined);
    if (duplicate(error)) { res.status(409).json({ success: false, error: { code: 'ORGANIZATION_CONFLICT', message: 'Organization identifier already exists.' } }); return; }
    next(error);
  }
});
organizationRouter.get('/current', requireTenant, async (req, res, next) => {
  try { const organization = await Organization.findById(req.tenant!.organizationId).select('_id name slug status').lean(); res.status(200).json({ success: true, data: { ...organization, role: req.tenant!.role } }); }
  catch (error) { next(error); }
});
organizationRouter.get('/current/members', requireTenant, async (req, res, next) => {
  try {
    const members = await Membership.find({ organizationId: req.tenant!.organizationId, status: 'active' }).populate('userId', 'name email').sort({ createdAt: 1 }).lean();
    res.status(200).json({ success: true, data: members.map(item => { const user = item.userId as unknown as { _id: Types.ObjectId; name: string; email: string }; return { id: String(item._id), user: { id: String(user._id), name: user.name, email: user.email }, role: item.role }; }) });
  } catch (error) { next(error); }
});
organizationRouter.post('/current/members', requireTenant, authorizeRoles('owner','admin'), async (req, res, next) => {
  const parsed = addMemberSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'A valid existing account and role are required.' } }); return; }
  if (parsed.data.role === 'admin' && req.tenant!.role !== 'owner') { res.status(403).json({ success: false, error: { code: 'ROLE_GRANT_DENIED', message: 'Only an owner can grant admin access.' } }); return; }
  try {
    const user = await User.findOne(mongoose.sanitizeFilter({ email: parsed.data.email, status: 'active' })).select('_id name email').lean();
    if (!user) { res.status(404).json({ success: false, error: { code: 'USER_NOT_FOUND', message: 'The user must register before being added.' } }); return; }
    const existing = await Membership.findOne({ organizationId: req.tenant!.organizationId, userId: user._id });
    if (existing && existing.status !== 'removed') { res.status(409).json({ success: false, error: { code: 'MEMBERSHIP_EXISTS', message: 'User already has an active or suspended membership.' } }); return; }
    const membership = existing ? Object.assign(existing, { role: parsed.data.role, status: 'active' as const }) : await Membership.create({ organizationId: req.tenant!.organizationId, userId: user._id, role: parsed.data.role, status: 'active' });
    if (existing) await membership.save();
    await audit(new Types.ObjectId(req.tenant!.organizationId), actor(req), existing ? 'membership.reactivated' : 'membership.created', 'membership', String(membership._id), { role: membership.role, memberUserId: String(user._id) });
    res.status(existing ? 200 : 201).json({ success: true, data: { id: String(membership._id), user: { id: String(user._id), name: user.name, email: user.email }, role: membership.role } });
  } catch (error) { if (duplicate(error)) { res.status(409).json({ success: false, error: { code: 'MEMBERSHIP_EXISTS', message: 'User is already a member.' } }); return; } next(error); }
});
organizationRouter.patch('/current/members/:membershipId', requireTenant, authorizeRoles('owner','admin'), async (req, res, next) => {
  const membershipId = String(req.params.membershipId ?? ''), parsed = updateMemberSchema.safeParse(req.body);
  if (!Types.ObjectId.isValid(membershipId) || !parsed.success) { res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'A valid membership and role are required.' } }); return; }
  if (parsed.data.role === 'admin' && req.tenant!.role !== 'owner') { res.status(403).json({ success: false, error: { code: 'ROLE_GRANT_DENIED', message: 'Only an owner can grant admin access.' } }); return; }
  try {
    const membership = await Membership.findOne({ _id: membershipId, organizationId: req.tenant!.organizationId, status: 'active' });
    if (!membership) { res.status(404).json({ success: false, error: { code: 'MEMBERSHIP_NOT_FOUND', message: 'Membership not found.' } }); return; }
    if (membership.role === 'owner') { res.status(409).json({ success: false, error: { code: 'OWNER_PROTECTED', message: 'Owner role cannot be changed in this milestone.' } }); return; }
    membership.role = parsed.data.role; await membership.save();
    await audit(new Types.ObjectId(req.tenant!.organizationId), actor(req), 'membership.role_changed', 'membership', membershipId, { role: membership.role });
    res.status(200).json({ success: true, data: { id: membershipId, role: membership.role } });
  } catch (error) { next(error); }
});
organizationRouter.delete('/current/members/:membershipId', requireTenant, authorizeRoles('owner','admin'), async (req, res, next) => {
  const membershipId = String(req.params.membershipId ?? '');
  if (!Types.ObjectId.isValid(membershipId)) { res.status(400).json({ success: false, error: { code: 'INVALID_MEMBERSHIP_ID', message: 'Membership identifier is invalid.' } }); return; }
  try {
    const membership = await Membership.findOne({ _id: membershipId, organizationId: req.tenant!.organizationId, status: 'active' });
    if (!membership) { res.status(404).json({ success: false, error: { code: 'MEMBERSHIP_NOT_FOUND', message: 'Membership not found.' } }); return; }
    if (membership.role === 'owner') { res.status(409).json({ success: false, error: { code: 'OWNER_PROTECTED', message: 'Owner cannot be removed without an ownership transfer workflow.' } }); return; }
    membership.status = 'removed'; await membership.save();
    await audit(new Types.ObjectId(req.tenant!.organizationId), actor(req), 'membership.removed', 'membership', membershipId, { userId: String(membership.userId) });
    res.status(200).json({ success: true, data: { removed: true } });
  } catch (error) { next(error); }
});
