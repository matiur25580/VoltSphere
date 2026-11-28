import { Schema, model } from 'mongoose';
const refreshSessionSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'VoltSphereUser', required: true, index: true },
  familyId: { type: String, required: true, index: true },
  tokenHash: { type: String, required: true, unique: true, select: false },
  replacedByTokenHash: { type: String, default: null, select: false },
  expiresAt: { type: Date, required: true },
  revokedAt: { type: Date, default: null },
  lastUsedAt: { type: Date, default: null },
  userAgent: { type: String, maxlength: 300, default: '' },
  ipAddress: { type: String, maxlength: 80, default: '' }
}, { timestamps: true, versionKey: false });
refreshSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
refreshSessionSchema.index({ familyId: 1, revokedAt: 1 });
export const RefreshSession = model('VoltSphereRefreshSession', refreshSessionSchema);
