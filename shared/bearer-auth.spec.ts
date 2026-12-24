import { SignJWT } from 'jose';
import { describe, expect, it } from 'vitest';

import { verifyBearerToken } from './bearer-auth.js';

const secret = 'test-jwt-secret-with-enough-length';

async function signSession(claims: {
  userId: string;
  role: string;
  tokenVersion?: number;
}): Promise<string> {
  const key = new TextEncoder().encode(secret);
  const jwt = new SignJWT({
    userId: claims.userId,
    role: claims.role,
    ...(claims.tokenVersion === undefined ? {} : { tokenVersion: claims.tokenVersion }),
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('1h');
  return jwt.sign(key);
}

describe('verifyBearerToken', () => {
  it('rejects sessions issued before password reset when tokenVersion is missing (legacy → 0)', async () => {
    const token = await signSession({ userId: 'user-1', role: 'client' });

    const outcome = await verifyBearerToken(
      `Bearer ${token}`,
      secret,
      async () => 1,
    );

    expect(outcome).toBe('invalid');
  });

  it('accepts when JWT tokenVersion matches stored value', async () => {
    const token = await signSession({ userId: 'user-1', role: 'client', tokenVersion: 2 });

    const outcome = await verifyBearerToken(
      `Bearer ${token}`,
      secret,
      async () => 2,
    );

    expect(outcome).toEqual({ userId: 'user-1', role: 'client' });
  });

  it('rejects stale JWT after stored token_version increments', async () => {
    const token = await signSession({ userId: 'user-1', role: 'admin', tokenVersion: 1 });

    const outcome = await verifyBearerToken(
      `Bearer ${token}`,
      secret,
      async () => 2,
    );

    expect(outcome).toBe('invalid');
  });
});