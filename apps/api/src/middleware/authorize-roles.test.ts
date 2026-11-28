import { describe, expect, it } from 'vitest';
import { hasPermission } from './authorize-roles.js';
describe('VoltSphere organization RBAC', () => {
  it('limits energy writes to owner, admin and energy manager', () => {
    expect(hasPermission('owner','energy:write')).toBe(true);
    expect(hasPermission('admin','energy:write')).toBe(true);
    expect(hasPermission('energy_manager','energy:write')).toBe(true);
    expect(hasPermission('analyst','energy:write')).toBe(false);
    expect(hasPermission('viewer','energy:write')).toBe(false);
  });
  it('keeps member administration with owner and admin', () => {
    expect(hasPermission('owner','members:write')).toBe(true);
    expect(hasPermission('admin','members:write')).toBe(true);
    expect(hasPermission('energy_manager','members:write')).toBe(false);
  });
});
