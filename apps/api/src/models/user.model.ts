import { Schema, model } from 'mongoose';
const userSchema = new Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254, index: true },
  passwordHash: { type: String, required: true, select: false },
  status: { type: String, enum: ['active', 'suspended'], default: 'active', required: true }
}, { timestamps: true, versionKey: false });
export const User = model('VoltSphereUser', userSchema);
