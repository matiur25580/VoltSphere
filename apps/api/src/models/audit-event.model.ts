import { Schema, model } from 'mongoose';
const auditEventSchema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, ref: 'VoltSphereOrganization', required: true, index: true },
  actorUserId: { type: Schema.Types.ObjectId, ref: 'VoltSphereUser', required: true },
  action: { type: String, required: true, maxlength: 100 },
  targetType: { type: String, required: true, maxlength: 80 },
  targetId: { type: String, default: null, maxlength: 100 },
  metadata: { type: Schema.Types.Mixed, default: {} }
}, { timestamps: true, versionKey: false });
auditEventSchema.index({ organizationId: 1, createdAt: -1 });
export const AuditEvent = model('VoltSphereAuditEvent', auditEventSchema);
