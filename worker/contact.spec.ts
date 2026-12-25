import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CONTACT_RATE_LIMIT, contactRateLimitKey, contactRateLimitStore } from '../shared/contact-rate-limit.js';
import { escapeHtml } from '../shared/contact-form.js';
import { clearContactRateLimitForTests, handleContactPost } from './contact.js';

const resendFetch = vi.fn();

function jsonResponder(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
}

function contactRequest(
  body: unknown,
  options?: { ip?: string; origin?: string; url?: string; method?: string },
): Request {
  const url = options?.url ?? 'https://mustard-seed-solutions.com/api/contact';
  const method = options?.method ?? 'POST';
  const headers: Record<string, string> = {
    'CF-Connecting-IP': options?.ip ?? '203.0.113.50',
    ...(options?.origin ? { Origin: options.origin } : {}),
  };
  if (method !== 'GET' && method !== 'HEAD') {
    headers['content-type'] = 'application/json';
  }
  const init: RequestInit = { method, headers };
  if (method !== 'GET' && method !== 'HEAD') {
    init.body = typeof body === 'string' ? body : JSON.stringify(body);
  }
  return new Request(url, init);
}

const validBody = {
  name: 'Alex Owner',
  email: 'alex@example.com',
  business: 'Alex Bakery',
  interest: 'website-build',
  summary: 'Need a new website with online ordering.',
  companyWebsite: '',
};

function envWithResend() {
  return {
    RESEND_API_KEY: 're_test_key',
    PASSWORD_RESET_FROM_EMAIL: 'Mustard Seed <hello@mustard-seed-solutions.com>',
  };
}

describe('POST /api/contact', () => {
  beforeEach(() => {
    clearContactRateLimitForTests();
    resendFetch.mockReset();
    vi.stubGlobal('fetch', resendFetch);
    resendFetch.mockResolvedValue(new Response('{}', { status: 200 }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns 405 for non-POST methods', async () => {
    const response = await handleContactPost(
      contactRequest(validBody, { method: 'GET' }),
      envWithResend(),
      jsonResponder,
    );
    expect(response.status).toBe(405);
    expect(resendFetch).not.toHaveBeenCalled();
  });

  it('returns 400 for malformed JSON', async () => {
    const response = await handleContactPost(
      contactRequest('not-json'),
      envWithResend(),
      jsonResponder,
    );
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'Invalid request.' });
  });

  it('returns 400 for non-object JSON bodies', async () => {
    const response = await handleContactPost(contactRequest(['x']), envWithResend(), jsonResponder);
    expect(response.status).toBe(400);
  });

  it('returns 503 when Resend config is missing before rate limiting', async () => {
    const ip = '198.51.100.77';
    const key = contactRateLimitKey(ip);
    for (let i = 0; i < CONTACT_RATE_LIMIT.maxRequests + 2; i += 1) {
      contactRateLimitStore.check(key, CONTACT_RATE_LIMIT);
    }

    const response = await handleContactPost(
      contactRequest(validBody, { ip }),
      {},
      jsonResponder,
    );
    expect(response.status).toBe(503);
    expect(contactRateLimitStore.check(key, CONTACT_RATE_LIMIT).allowed).toBe(false);
    expect(resendFetch).not.toHaveBeenCalled();
  });

  it('returns 200 for honeypot without calling Resend', async () => {
    const response = await handleContactPost(
      contactRequest({ ...validBody, companyWebsite: 'http://spam.example' }),
      envWithResend(),
      jsonResponder,
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(resendFetch).not.toHaveBeenCalled();
  });

  it('returns 400 for validation failures', async () => {
    const response = await handleContactPost(
      contactRequest({ ...validBody, email: 'not-an-email' }),
      envWithResend(),
      jsonResponder,
    );
    expect(response.status).toBe(400);
    expect(resendFetch).not.toHaveBeenCalled();
  });

  it('sends email on happy path', async () => {
    const response = await handleContactPost(
      contactRequest(validBody),
      envWithResend(),
      jsonResponder,
    );
    expect(response.status).toBe(200);
    expect(resendFetch).toHaveBeenCalledTimes(1);
    const [, init] = resendFetch.mock.calls[0] as [string, RequestInit];
    const payload = JSON.parse(String(init.body)) as { html: string; subject: string };
    expect(payload.subject).toContain('Website Build');
    expect(payload.html).toContain(escapeHtml('Alex Owner'));
  });

  it('escapes HTML in outgoing email', async () => {
    await handleContactPost(
      contactRequest({
        ...validBody,
        name: '<script>alert(1)</script>',
        summary: 'Tom & Jerry <test>',
      }),
      envWithResend(),
      jsonResponder,
    );
    const [, init] = resendFetch.mock.calls[0] as [string, RequestInit];
    const payload = JSON.parse(String(init.body)) as { html: string };
    expect(payload.html).not.toContain('<script>');
    expect(payload.html).toContain('&lt;script&gt;');
    expect(payload.html).toContain('Tom &amp; Jerry');
  });

  it('returns 429 when rate limited', async () => {
    const ip = '203.0.113.99';
    const key = contactRateLimitKey(ip);
    for (let i = 0; i < CONTACT_RATE_LIMIT.maxRequests; i += 1) {
      contactRateLimitStore.check(key, CONTACT_RATE_LIMIT);
    }

    const response = await handleContactPost(
      contactRequest(validBody, { ip }),
      envWithResend(),
      jsonResponder,
    );
    expect(response.status).toBe(429);
    expect(response.headers.get('Retry-After')).toMatch(/^\d+$/);
    expect(resendFetch).not.toHaveBeenCalled();
  });

  it('returns generic error when Resend fails', async () => {
    resendFetch.mockResolvedValue(new Response('error', { status: 500 }));
    const response = await handleContactPost(
      contactRequest(validBody),
      envWithResend(),
      jsonResponder,
    );
    expect(response.status).toBe(500);
    const body = (await response.json()) as { error: string };
    expect(body.error).toMatch(/something went wrong/i);
    expect(body.error).not.toMatch(/resend/i);
  });

  it('rejects disallowed Origin', async () => {
    const response = await handleContactPost(
      contactRequest(validBody, { origin: 'https://evil.example' }),
      envWithResend(),
      jsonResponder,
    );
    expect(response.status).toBe(403);
    expect(resendFetch).not.toHaveBeenCalled();
  });
});