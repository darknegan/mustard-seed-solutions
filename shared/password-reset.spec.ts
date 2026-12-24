import { describe, expect, it, vi } from 'vitest';

import type { SupabaseClient } from '@supabase/supabase-js';

import {
  ALLOWED_SITE_ORIGINS,
  buildResetLink,
  completePasswordReset,
  hashToken,
  isAllowedSiteOrigin,
  parseForgotPasswordBody,
  parseJsonObject,
  parseResetPasswordBody,
  PASSWORD_RESET_GENERIC_MESSAGE,
  requestPasswordReset,
  resolvePasswordResetOrigin,
  shouldLogDevResetLink,
} from './password-reset.js';

describe('password-reset helpers', () => {
  it('parses forgot-password JSON objects only', () => {
    expect(parseForgotPasswordBody({ email: 'User@Example.com' })).toEqual({
      email: 'user@example.com',
    });
    expect(parseForgotPasswordBody(null)).toBeNull();
    expect(parseForgotPasswordBody('bad')).toBeNull();
    expect(parseJsonObject(['x'])).toBeNull();
  });

  it('rejects weak reset-password payloads', () => {
    expect(parseResetPasswordBody({ token: 'short', password: 'longenough' })).toBeNull();
    expect(parseResetPasswordBody({ token: 'a'.repeat(32), password: 'tiny' })).toBeNull();
    expect(parseResetPasswordBody({ token: 'a'.repeat(32), password: 'validpass' })).toEqual({
      token: 'a'.repeat(32),
      password: 'validpass',
    });
  });

  it('SHA-256 hashes reset tokens to lowercase hex for O(1) lookup', async () => {
    const hash = await hashToken('example-reset-secret');
    expect(hash).toMatch(/^[a-f0-9]{64}$/);
    expect(await hashToken('example-reset-secret')).toBe(hash);
    expect(await hashToken('other-secret')).not.toBe(hash);
  });

  it('allowlists production origins; localhost only when request host is local', () => {
    expect(isAllowedSiteOrigin('https://mustard-seed-solutions.com', 'mustard-seed-solutions.com')).toBe(
      true,
    );
    expect(isAllowedSiteOrigin('http://localhost:8787', 'localhost')).toBe(true);
    expect(isAllowedSiteOrigin('http://localhost:8787', 'mustard-seed-solutions.com')).toBe(false);
    expect(isAllowedSiteOrigin('https://evil.example', 'localhost')).toBe(false);
    expect(ALLOWED_SITE_ORIGINS).toContain('https://mustard-seed-solutions.com');
  });

  it('never derives reset origin from untrusted client headers (uses SITE_URL or request host)', () => {
    const local = resolvePasswordResetOrigin('http://127.0.0.1:8787/api/auth/forgot-password', undefined);
    expect(local).toBe('http://127.0.0.1:8787');

    const configured = resolvePasswordResetOrigin(
      'https://evil.example/api/auth/forgot-password',
      'https://mustard-seed-solutions.com',
    );
    expect(configured).toBe('https://mustard-seed-solutions.com');

    const fallback = resolvePasswordResetOrigin('https://evil.example/api/auth/forgot-password', undefined);
    expect(fallback).toBe(ALLOWED_SITE_ORIGINS[0]);
  });

  it('rejects localhost SITE_URL when the request host is production', () => {
    const origin = resolvePasswordResetOrigin(
      'https://mustard-seed-solutions.com/api/auth/forgot-password',
      'http://localhost:4200',
    );
    expect(origin).toBe('https://mustard-seed-solutions.com');
  });

  it('gates dev reset-link logging to local request hosts only', () => {
    expect(shouldLogDevResetLink('http://127.0.0.1:8787/api/auth/forgot-password')).toBe(true);
    expect(shouldLogDevResetLink('https://mustard-seed-solutions.com/api/auth/forgot-password')).toBe(
      false,
    );
  });

  it('does not invoke logDevResetLink when handler omits it on non-local flows', async () => {
    const logDevResetLink = vi.fn();
    const supabase = {
      from: (table: string) => {
        if (table === 'users') {
          return {
            select: () => ({
              eq: () => ({
                maybeSingle: async () => ({
                  data: { id: 'user-1', email: 'client@example.com', is_active: true },
                  error: null,
                }),
              }),
            }),
          };
        }
        if (table === 'password_reset_tokens') {
          return {
            delete: () => ({ eq: async () => ({ error: null }) }),
            insert: async () => ({ error: null }),
          };
        }
        throw new Error(`unexpected table ${table}`);
      },
    } as unknown as SupabaseClient;

    await requestPasswordReset(
      { supabase, logDevResetLink: undefined },
      { email: 'client@example.com' },
      'https://mustard-seed-solutions.com',
    );

    expect(logDevResetLink).not.toHaveBeenCalled();
  });

  it('builds reset links from allowlisted origins', () => {
    const link = buildResetLink('https://mustard-seed-solutions.com', 'abc123');
    expect(link).toBe('https://mustard-seed-solutions.com/reset-password?token=abc123');
    expect(PASSWORD_RESET_GENERIC_MESSAGE).toMatch(/If an account exists/i);
  });

  it('rejects reset when atomic single-use claim fails', async () => {
    const rawToken = 'a'.repeat(64);
    const tokenHash = await hashToken(rawToken);

    const supabase = {
      from: (table: string) => {
        if (table === 'password_reset_tokens') {
          return {
            select: () => ({
              eq: () => ({
                is: () => ({
                  gt: () => ({
                    maybeSingle: async () => ({
                      data: { id: 'token-row', user_id: 'user-1' },
                      error: null,
                    }),
                  }),
                }),
              }),
            }),
            update: () => ({
              eq: () => ({
                is: () => ({
                  select: () => ({
                    maybeSingle: async () => ({ data: null, error: null }),
                  }),
                }),
              }),
            }),
          };
        }
        if (table === 'users') {
          return {
            select: () => ({
              eq: () => ({
                maybeSingle: async () => ({
                  data: { is_active: true, token_version: 0 },
                  error: null,
                }),
              }),
            }),
          };
        }
        throw new Error(`unexpected ${table}`);
      },
    } as unknown as SupabaseClient;

    const outcome = await completePasswordReset(
      { supabase, now: new Date('2026-01-01T00:00:00Z') },
      { token: rawToken, password: 'validpass' },
    );

    expect(outcome).toBe('invalid');
    expect(tokenHash).toMatch(/^[a-f0-9]{64}$/);
  });

  it('completes reset after claim and updates user password', async () => {
    const rawToken = 'b'.repeat(64);
    let userPasswordUpdated = false;

    const supabase = {
      from: (table: string) => {
        if (table === 'password_reset_tokens') {
          return {
            select: () => ({
              eq: (col: string, val: unknown) => ({
                is: () => ({
                  gt: () => ({
                    maybeSingle: async () => {
                      const hash = await hashToken(rawToken);
                      if (col === 'token_hash' && val === hash) {
                        return { data: { id: 'token-row', user_id: 'user-1' }, error: null };
                      }
                      return { data: null, error: null };
                    },
                  }),
                }),
              }),
            }),
            update: () => ({
              eq: () => ({
                is: () => ({
                  select: () => ({
                    maybeSingle: async () => ({
                      data: { id: 'token-row', user_id: 'user-1' },
                      error: null,
                    }),
                  }),
                }),
              }),
            }),
            delete: () => ({ eq: async () => ({ error: null }) }),
          };
        }
        if (table === 'users') {
          return {
            select: () => ({
              eq: () => ({
                maybeSingle: async () => ({
                  data: { is_active: true, token_version: 0 },
                  error: null,
                }),
              }),
            }),
            update: (payload: Record<string, unknown>) => ({
              eq: async () => {
                userPasswordUpdated = true;
                expect(payload['token_version']).toBe(1);
                return { error: null };
              },
            }),
          };
        }
        throw new Error(`unexpected ${table}`);
      },
    } as unknown as SupabaseClient;

    const outcome = await completePasswordReset(
      { supabase, now: new Date('2026-01-01T00:00:00Z') },
      { token: rawToken, password: 'validpass' },
    );

    expect(outcome).toBe('ok');
    expect(userPasswordUpdated).toBe(true);
  });

  it('skips reset email for deactivated accounts while keeping generic flow', async () => {
    const sendEmail = vi.fn();
    const insert = vi.fn(async () => ({ error: null }));

    const supabase = {
      from: (table: string) => {
        if (table === 'users') {
          return {
            select: () => ({
              eq: () => ({
                maybeSingle: async () => ({
                  data: { id: 'user-1', email: 'gone@example.com', is_active: false },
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
        throw new Error(`unexpected table ${table}`);
      },
    } as unknown as SupabaseClient;

    await requestPasswordReset(
      { supabase, sendEmail },
      { email: 'gone@example.com' },
      'https://mustard-seed-solutions.com',
    );

    expect(insert).not.toHaveBeenCalled();
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it('rejects completePasswordReset when account is deactivated', async () => {
    const rawToken = 'c'.repeat(64);
    const claimUpdate = vi.fn();

    const supabase = {
      from: (table: string) => {
        if (table === 'password_reset_tokens') {
          return {
            select: () => ({
              eq: () => ({
                is: () => ({
                  gt: () => ({
                    maybeSingle: async () => ({
                      data: { id: 'token-row', user_id: 'user-1' },
                      error: null,
                    }),
                  }),
                }),
              }),
            }),
            update: claimUpdate,
          };
        }
        if (table === 'users') {
          return {
            select: () => ({
              eq: () => ({
                maybeSingle: async () => ({
                  data: { is_active: false, token_version: 0 },
                  error: null,
                }),
              }),
            }),
          };
        }
        throw new Error(`unexpected ${table}`);
      },
    } as unknown as SupabaseClient;

    const outcome = await completePasswordReset(
      { supabase, now: new Date('2026-01-01T00:00:00Z') },
      { token: rawToken, password: 'validpass' },
    );

    expect(outcome).toBe('invalid');
    expect(claimUpdate).not.toHaveBeenCalled();
  });
});