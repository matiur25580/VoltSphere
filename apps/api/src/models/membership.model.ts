import { Schema, model } from 'mongoose';
export const ORGANIZATION_ROLES = ['owner', 'admin', 'energy_manager', 'analyst', 'viewer'] as const;
const membershipSchema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, ref: 'VoltSphereOrganization', required: true, immutable: true, index: true },
  userId: { type: Schema.Types.ObjectId, ref: 'VoltSphereUser', required: true, immutable: true, index: true },
  role: { type: String, enum: ORGANIZATION_ROLES, required: true },
  status: { type: String, enum: ['active', 'suspended', 'removed'], default: 'active', required: true }
}, { timestamps: true, versionKey: false });
membershipSchema.index({ organizationId: 1, userId: 1 }, { unique: true });
export const Membership = model('VoltSphereMembership', membershipSchema);
