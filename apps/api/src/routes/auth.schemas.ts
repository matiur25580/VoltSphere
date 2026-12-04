import { z } from 'zod';
export const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254).transform(value => value.toLowerCase()),
  password: z.string().min(12).max(128).regex(/[A-Za-z]/).regex(/[0-9]/)
}).strict();
export const loginSchema = z.object({
  email: z.string().trim().email().max(254).transform(value => value.toLowerCase()),
  password: z.string().min(1).max(128)
}).strict();
export const createOrganizationSchema = z.object({ name: z.string().trim().min(2).max(140) }).strict();
export const addMemberSchema = z.object({
  email: z.string().trim().email().max(254).transform(value => value.toLowerCase()),
  role: z.enum(['admin', 'energy_manager', 'analyst', 'viewer'])
}).strict();
export const updateMemberSchema = z.object({
  role: z.enum(['admin', 'energy_manager', 'analyst', 'viewer'])
}).strict();
