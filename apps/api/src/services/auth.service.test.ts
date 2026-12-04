import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword, createAccessToken, verifyAccessToken, createRefreshToken, hashRefreshToken } from './auth.service.js';
describe('VoltSphere identity primitives', () => {
  it('hashes passwords and verifies only the correct secret', async () => {
    const hash = await hashPassword('EnergyGridSecure123');
    expect(hash).not.toBe('EnergyGridSecure123');
    expect(await verifyPassword('EnergyGridSecure123', hash)).toBe(true);
    expect(await verifyPassword('wrong-password', hash)).toBe(false);
  });
  it('issues short-lived signed access tokens for the expected audience', () => {
    const userId = '65a000000000000000000001';
    expect(verifyAccessToken(createAccessToken(userId))).toBe(userId);
    expect(verifyAccessToken('invalid.token.value')).toBeNull();
  });
  it('stores only a digest of opaque refresh tokens', () => {
    const token = createRefreshToken();
    expect(token.length).toBeGreaterThan(40);
    expect(hashRefreshToken(token)).not.toBe(token);
    expect(hashRefreshToken(token)).toHaveLength(64);
  });
});
