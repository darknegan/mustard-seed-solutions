import { describe, expect, it } from 'vitest';

import { buildSitemapXml } from '../shared/site-routing.js';

describe('sitemap.xml payload', () => {
  it('uses application/xml content type shape expected by the worker handler', () => {
    const body = buildSitemapXml();
    expect(body).toMatch(/<loc>https:\/\/mustard-seed-solutions\.com\/portfolio<\/loc>/);
    expect(body).toMatch(/<loc>https:\/\/mustard-seed-solutions\.com\/<\/loc>/);
  });
});