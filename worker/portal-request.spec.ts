import type { SupabaseClient } from '@supabase/supabase-js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import worker, { type Env } from './index.js';
import { clearPortalRequestRateLimitForTests, handlePortalRequestPost } from './portal-request.js';

const resendFetch = vi.fn();
const env = { RESEND_API_KEY: 're_test_key', PASSWORD_RESET_FROM_EMAIL: 'portal@example.com' };
const client = {
  email: 'sam@example.com',
  first_name: 'Sam',
  last_name: 'Client',
  company_name: 'Oak Street Bakery',
  is_active: true,
};
const change = {
  kind: 'change',
  updateType: 'Text update',
  pageArea: 'Home page',
  details: 'Please change <b>our hours</b> to 9am.',
  timing: 'This week',
};
const issue = {
  kind: 'issue',
  pageUrl: '/contact',
  issueType: 'This page feels slow',
  device: 'Phone',
  details: 'The map takes a long time to load.',
};

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status });
}

function supabaseWithUser(user: unknown): SupabaseClient {
  const maybeSingle = async () => ({ data: user, error: null });
  return {
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle }) }) }),
  } as unknown as SupabaseClient;
}

function post(body: unknown, user: unknown = client, routeEnv: object = env): Promise<Response> {
  const request = new Request('https://mustard-seed-solutions.com/api/client/portal-request', {
    method: 'POST',
    body: JSON.stringify(body),
  });
  return handlePortalRequestPost(request, routeEnv, supabaseWithUser(user), 'user-1', json);
}

describe('POST /api/client/portal-request', () => {
  beforeEach(() => {
    clearPortalRequestRateLimitForTests();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    resendFetch.mockReset();
    resendFetch.mockImplementation(async () => new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', resendFetch);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('emails a change request to the studio, replying to the client, with values escaped', async () => {
    expect((await post(change)).status).toBe(201);
    const email = JSON.parse(resendFetch.mock.calls[0]?.[1].body);
    expect(email.to).toEqual(['drake@mustard-seed-solutions.com']);
    expect(email.reply_to).toBe('sam@example.com');
    expect(email.subject).toBe('Change request — Oak Street Bakery');
    expect(email.html).toContain('&lt;b&gt;our hours&lt;/b&gt;');
    expect(email.html).toContain('This week');
  });

  it('emails an issue report', async () => {
    expect((await post(issue)).status).toBe(201);
    const email = JSON.parse(resendFetch.mock.calls[0]?.[1].body);
    expect(email.subject).toBe('Issue report — Oak Street Bakery');
    expect(email.html).toContain('The map takes a long time to load.');
  });

  it.each([
    { ...change, kind: 'other' },
    { ...change, details: 'short' },
    { ...issue, device: '' },
    null,
  ])('rejects an invalid body without sending', async (body) => {
    expect((await post(body)).status).toBe(400);
    expect(resendFetch).not.toHaveBeenCalled();
  });

  it('reports failure when email is not configured or the provider rejects it', async () => {
    expect((await post(change, client, {})).status).toBe(503);
    resendFetch.mockImplementation(async () => new Response('no', { status: 500 }));
    expect((await post(change)).status).toBe(502);
  });

  it('refuses a deactivated client', async () => {
    expect((await post(change, { ...client, is_active: false })).status).toBe(403);
    expect(resendFetch).not.toHaveBeenCalled();
  });

  it('limits repeated submissions', async () => {
    for (let i = 0; i < 10; i += 1) {
      expect((await post(change)).status).toBe(201);
    }
    expect((await post(change)).status).toBe(429);
  });

  it('requires sign-in on the live route', async () => {
    const response = await worker.fetch(
      new Request('https://mustard-seed-solutions.com/api/client/portal-request', {
        method: 'POST',
      }),
      {
        SUPABASE_URL: 'https://db.example.com',
        SUPABASE_SERVICE_ROLE_KEY: 'k',
        JWT_SECRET: 's',
      } as Env,
      {} as ExecutionContext,
    );
    expect(response.status).toBe(401);
  });
});
