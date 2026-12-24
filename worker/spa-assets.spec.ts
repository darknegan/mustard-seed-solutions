import { describe, expect, it, vi } from 'vitest';

import { routeStaticAndSpa } from './spa-assets.js';

function mockAssets(handler: (req: Request) => Response | Promise<Response>): Fetcher {
  return {
    fetch: vi.fn(handler),
  } as unknown as Fetcher;
}

describe('routeStaticAndSpa', () => {
  it('returns 404 status with index HTML for unknown document routes', async () => {
    const assets = mockAssets((req) => {
      if (req.url.includes('/index.html')) {
        return new Response('<!doctype html><html></html>', {
          status: 200,
          headers: { 'content-type': 'text/html' },
        });
      }
      return new Response('missing', { status: 404 });
    });

    const response = await routeStaticAndSpa(
      new Request('https://mustard-seed-solutions.com/this-route-is-missing'),
      assets,
    );

    expect(response?.status).toBe(404);
    expect(response?.headers.get('content-type')).toContain('text/html');
    await expect(response?.text()).resolves.toContain('<!doctype html>');
  });

  it('returns 200 with index HTML for known marketing routes', async () => {
    const assets = mockAssets((req) => {
      if (req.url.includes('/index.html')) {
        return new Response('<html></html>', { status: 200 });
      }
      return new Response('missing', { status: 404 });
    });

    const response = await routeStaticAndSpa(
      new Request('https://mustard-seed-solutions.com/about'),
      assets,
    );

    expect(response?.status).toBe(200);
  });

  it('passes static asset requests to the asset binding', async () => {
    const assets = mockAssets(() => new Response('bundle', { status: 200 }));

    const request = new Request('https://mustard-seed-solutions.com/main-1234.js');
    const response = await routeStaticAndSpa(request, assets);

    expect(response?.status).toBe(200);
    expect(assets.fetch).toHaveBeenCalledWith(request);
  });
});