import { describe, expect, it } from 'vitest';

import { serveSitemapRequest } from './sitemap-response.js';

describe('serveSitemapRequest', () => {
  it('returns HEAD /sitemap.xml with XML content type and empty body', async () => {
    const response = serveSitemapRequest(
      new Request('https://mustard-seed-solutions.com/sitemap.xml', { method: 'HEAD' }),
    );

    expect(response?.status).toBe(200);
    expect(response?.headers.get('content-type')).toContain('application/xml');
    expect(await response?.text()).toBe('');
  });

  it('returns GET /sitemap.xml with XML body', async () => {
    const response = serveSitemapRequest(
      new Request('https://mustard-seed-solutions.com/sitemap.xml', { method: 'GET' }),
    );

    expect(response?.status).toBe(200);
    const body = await response?.text();
    expect(body).toContain('<urlset');
  });
});