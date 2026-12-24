import { jwtVerify } from 'jose';

import { jwtMatchesStoredTokenVersion, readTokenVersionFromPayload } from './jwt-session.js';

export type BearerAuthFailure = 'missing' | 'invalid';

export interface BearerAuthSuccess {
  readonly userId: string;
  readonly role: string;
}

export async function verifyBearerToken(
  authorizationHeader: string | null,
  jwtSecret: string,
  loadStoredTokenVersion: (userId: string) => Promise<number | null>,
): Promise<BearerAuthSuccess | BearerAuthFailure> {
  if (!authorizationHeader?.startsWith('Bearer ')) {
    return 'missing';
  }

  const token = authorizationHeader.slice(7);
  let payload: Record<string, unknown>;
  try {
    const key = new TextEncoder().encode(jwtSecret);
    const verified = await jwtVerify(token, key);
    payload = verified.payload as Record<string, unknown>;
  } catch {
    return 'invalid';
  }

  const userId = payload['userId'];
  const role = payload['role'];
  if (typeof userId !== 'string' || typeof role !== 'string') {
    return 'invalid';
  }

  const jwtVersion = readTokenVersionFromPayload(payload);
  const storedVersion = await loadStoredTokenVersion(userId);
  if (storedVersion === null) {
    return 'invalid';
  }

  if (!jwtMatchesStoredTokenVersion(jwtVersion, storedVersion)) {
    return 'invalid';
  }

  return { userId, role };
}