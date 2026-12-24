import { describe, expect, it, vi } from 'vitest';

import type { Env } from './index.js';
import worker from './index.js';

function baseEnv(assets: Fetcher): Env {
  return {
    ASSETS: assets,
    JWT_SECRET: 'test-secret-test-secret-test-secret!!',
    SUPABASE_URL: 'https://example.supabase.co',
    SUPABASE_SERVICE_ROLE_KEY: 'service-role-key',
  };
}

describe('worker fetch — marketing', () => {
  it('serves /sitemap.xml as application/xml', async () => {
    const assets = { fetch: vi.fn() } as unknown as Fetcher;
    const response = await worker.fetch(
      new Request('https://mustard-seed-solutions.com/sitemap.xml'),
      baseEnv(assets),
      {} as ExecutionContext,
    );

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('application/xml');
    const body = await response.text();
    expect(body).toContain('<loc>https://mustard-seed-solutions.com/portfolio</loc>');
    expect(assets.fetch).not.toHaveBeenCalled();
  });

  it('returns HTTP 404 shell for unknown document paths', async () => {
    const assets = {
      fetch: vi.fn(async (req: Request) => {
        if (req.url.includes('/index.html')) {
          return new Response('<!doctype html><html></html>', {
            status: 200,
            headers: { 'content-type': 'text/html' },
          });
        }
        return new Response('missing', { status: 404 });
      }),
    } as unknown as Fetcher;

    const response = await worker.fetch(
      new Request('https://mustard-seed-solutions.com/does-not-exist'),
      baseEnv(assets),
      {} as ExecutionContext,
    );

    expect(response.status).toBe(404);
    expect(response.headers.get('content-type')).toContain('text/html');
  });
});