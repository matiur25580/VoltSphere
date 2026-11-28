import { describe, expect, it } from 'vitest';
import { registerSchema, loginSchema, createOrganizationSchema, addMemberSchema } from './auth.schemas.js';

describe('VoltSphere identity request schemas', () => {
  it('normalizes email and enforces a strong registration password', () => {
    const parsed = registerSchema.parse({ name: 'Alex Morgan', email: ' ALEX@EXAMPLE.COM ', password: 'EnergyGridSecure123' });
    expect(parsed.email).toBe('alex@example.com');
    expect(registerSchema.safeParse({ name: 'A', email: 'x', password: 'weak' }).success).toBe(false);
  });
  it('normalizes login email and rejects malformed login input', () => {
    expect(loginSchema.parse({ email: ' MEMBER@EXAMPLE.COM ', password: 'valid-password' }).email).toBe('member@example.com');
    expect(loginSchema.safeParse({ email: 'invalid', password: '' }).success).toBe(false);
  });
  it('rejects client-supplied privilege fields', () => {
    expect(registerSchema.safeParse({ name: 'Alex Morgan', email: 'alex@example.com', password: 'EnergyGridSecure123', role: 'owner' }).success).toBe(false);
  });
  it('does not allow owner role assignment through member requests', () => {
    expect(addMemberSchema.safeParse({ email: 'member@example.com', role: 'owner' }).success).toBe(false);
    expect(addMemberSchema.safeParse({ email: 'member@example.com', role: 'energy_manager' }).success).toBe(true);
  });
  it('validates organization names', () => {
    expect(createOrganizationSchema.safeParse({ name: 'Northstar Energy' }).success).toBe(true);
    expect(createOrganizationSchema.safeParse({ name: 'A' }).success).toBe(false);
  });
});
