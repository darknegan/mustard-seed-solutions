import { describe, expect, it } from 'vitest';

import {
  AUTH_RATE_LIMIT_FORGOT_PASSWORD,
  createRateLimitStore,
} from './auth-rate-limit.js';

describe('auth rate limiting', () => {
  it('returns 429 semantics after maxRequests in a window', () => {
    const store = createRateLimitStore();
    const limit = { windowMs: 60_000, maxRequests: 2 };
    const now = 1_000_000;

    expect(store.check('forgot:1.2.3.4', limit, now).allowed).toBe(true);
    expect(store.check('forgot:1.2.3.4', limit, now + 1).allowed).toBe(true);

    const blocked = store.check('forgot:1.2.3.4', limit, now + 2);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });

  it('isolates keys per route scope and IP', () => {
    const store = createRateLimitStore();
    const limit = { windowMs: 60_000, maxRequests: 1 };
    const now = 2_000_000;

    expect(store.check('forgot:10.0.0.1', limit, now).allowed).toBe(true);
    expect(store.check('reset:10.0.0.1', limit, now).allowed).toBe(true);
    expect(store.check('forgot:10.0.0.2', limit, now).allowed).toBe(true);

    expect(store.check('forgot:10.0.0.1', limit, now + 1).allowed).toBe(false);
    expect(store.check('reset:10.0.0.1', limit, now + 1).allowed).toBe(false);
    expect(store.check('forgot:10.0.0.2', limit, now + 1).allowed).toBe(false);
  });

  it('uses production forgot-password window defaults', () => {
    expect(AUTH_RATE_LIMIT_FORGOT_PASSWORD.maxRequests).toBeGreaterThan(0);
    expect(AUTH_RATE_LIMIT_FORGOT_PASSWORD.windowMs).toBeGreaterThan(0);
  });
});