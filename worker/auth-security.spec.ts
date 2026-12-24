import { describe, expect, it, vi, beforeEach } from 'vitest';

import {
  AUTH_RATE_LIMIT_FORGOT_PASSWORD,
  AUTH_RATE_LIMIT_RESET_PASSWORD,
  authRateLimitKey,
  authRateLimitStore,
} from '../shared/auth-rate-limit.js';
import { PASSWORD_RESET_GENERIC_MESSAGE } from '../shared/password-reset.js';

const mockCreateClient = vi.hoisted(() => vi.fn());

vi.mock('@supabase/supabase-js', () => ({
  createClient: mockCreateClient,
}));

import { forgotPassword, resetPassword, type Env } from './index.js';

function baseEnv(): Env {
  return {
    ASSETS: { fetch: async () => new Response('not found', { status: 404 }) },
    JWT_SECRET: 'worker-test-secret',
    SUPABASE_URL: 'https://example.supabase.co',
    SUPABASE_SERVICE_ROLE_KEY: 'service-role-key',
  };
}

function jsonRequest(url: string, body: unknown, ip = '203.0.113.10'): Request {
  return new Request(url, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'CF-Connecting-IP': ip,
    },
    body: JSON.stringify(body),
  });
}

describe('worker auth security routes', () => {
  beforeEach(() => {
    authRateLimitStore.clear();
    mockCreateClient.mockReset();
  });

  it('returns 400 for malformed forgot-password JSON bodies', async () => {
    const request = new Request('https://mustard-seed-solutions.com/api/auth/forgot-password', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: 'not-json',
    });

    const response = await forgotPassword(request, baseEnv());
    expect(response.status).toBe(400);
  });

  it('returns 400 for non-object forgot-password JSON', async () => {
    const response = await forgotPassword(
      jsonRequest('https://mustard-seed-solutions.com/api/auth/forgot-password', ['email']),
      baseEnv(),
    );
    expect(response.status).toBe(400);
  });

  it('returns 429 with Retry-After when forgot-password rate limit exceeded', async () => {
    const ip = '198.51.100.44';
    const key = authRateLimitKey('forgot', ip);
    for (let i = 0; i < AUTH_RATE_LIMIT_FORGOT_PASSWORD.maxRequests; i += 1) {
      authRateLimitStore.check(key, AUTH_RATE_LIMIT_FORGOT_PASSWORD);
    }

    const blocked = await forgotPassword(
      jsonRequest('https://mustard-seed-solutions.com/api/auth/forgot-password', { email: 'a@example.com' }, ip),
      baseEnv(),
    );
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get('Retry-After')).toMatch(/^\d+$/);
    expect(mockCreateClient).not.toHaveBeenCalled();
  });

  it('keeps generic 200 on forgot-password for deactivated accounts (no token insert)', async () => {
    const insert = vi.fn(async () => ({ error: null }));
    mockCreateClient.mockReturnValue({
      from: (table: string) => {
        if (table === 'users') {
          return {
            select: () => ({
              eq: () => ({
                maybeSingle: async () => ({
                  data: { id: 'u1', email: 'inactive@example.com', is_active: false },
                  error: null,
                }),
              }),
            }),
          };
        }
        if (table === 'password_reset_tokens') {
          return {
            delete: () => ({ eq: async () => ({ error: null }) }),
            insert,
          };
        }
        throw new Error(table);
      },
    });

    const response = await forgotPassword(
      jsonRequest('http://127.0.0.1:8787/api/auth/forgot-password', {
        email: 'inactive@example.com',
      }),
      baseEnv(),
    );

    const body = (await response.json()) as { message: string };
    expect(response.status).toBe(200);
    expect(body.message).toBe(PASSWORD_RESET_GENERIC_MESSAGE);
    expect(insert).not.toHaveBeenCalled();
  });

  it('returns 429 on login when rate limited after body validation', async () => {
    const { login } = await import('./index.js');
    const ip = '203.0.113.55';
    const key = authRateLimitKey('login', ip);
    const { AUTH_RATE_LIMIT_LOGIN } = await import('../shared/auth-rate-limit.js');
    for (let i = 0; i < AUTH_RATE_LIMIT_LOGIN.maxRequests; i += 1) {
      authRateLimitStore.check(key, AUTH_RATE_LIMIT_LOGIN);
    }

    const blocked = await login(
      jsonRequest(
        'https://mustard-seed-solutions.com/api/auth/login',
        { email: 'user@example.com', password: 'secretpass' },
        ip,
      ),
      baseEnv(),
    );
    expect(blocked.status).toBe(429);
    expect(mockCreateClient).not.toHaveBeenCalled();
  });

  it('returns 429 on reset-password when rate limited before Supabase', async () => {
    const ip = '192.0.2.99';
    const key = authRateLimitKey('reset', ip);
    for (let i = 0; i < AUTH_RATE_LIMIT_RESET_PASSWORD.maxRequests; i += 1) {
      authRateLimitStore.check(key, AUTH_RATE_LIMIT_RESET_PASSWORD);
    }

    const blocked = await resetPassword(
      jsonRequest(
        'https://mustard-seed-solutions.com/api/auth/reset-password',
        { token: 'a'.repeat(32), password: 'validpassword' },
        ip,
      ),
      baseEnv(),
    );
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get('Retry-After')).toBeTruthy();
    expect(mockCreateClient).not.toHaveBeenCalled();
  });
});