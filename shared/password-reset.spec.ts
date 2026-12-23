import { describe, expect, it } from 'vitest';

import {
  ALLOWED_SITE_ORIGINS,
  buildResetLink,
  isAllowedSiteOrigin,
  parseForgotPasswordBody,
  parseJsonObject,
  parseResetPasswordBody,
  PASSWORD_RESET_GENERIC_MESSAGE,
  resolvePasswordResetOrigin,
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

  it('allowlists production origins and localhost', () => {
    expect(isAllowedSiteOrigin('https://mustard-seed-solutions.com')).toBe(true);
    expect(isAllowedSiteOrigin('https://www.mustard-seed-solutions.com')).toBe(true);
    expect(isAllowedSiteOrigin('http://localhost:8787')).toBe(true);
    expect(isAllowedSiteOrigin('https://evil.example')).toBe(false);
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

  it('builds reset links from allowlisted origins', () => {
    const link = buildResetLink('https://mustard-seed-solutions.com', 'abc123');
    expect(link).toBe('https://mustard-seed-solutions.com/reset-password?token=abc123');
    expect(PASSWORD_RESET_GENERIC_MESSAGE).toMatch(/If an account exists/i);
  });
});