import { describe, expect, it } from 'vitest';

import {
  MSS_SITEMAP_PATHS,
  MSS_SITE_ORIGIN,
  buildSitemapXml,
  isSpaDocumentPathname,
  isStaticAssetPathname,
  normalizeSitePathname,
} from './site-routing.js';

describe('site routing helpers', () => {
  it('normalizes pathnames', () => {
    expect(normalizeSitePathname('/about/')).toBe('/about');
    expect(normalizeSitePathname('/')).toBe('/');
  });

  it('detects static asset paths', () => {
    expect(isStaticAssetPathname('/main-ABC123.js')).toBe(true);
    expect(isStaticAssetPathname('/portfolio/preview-remotely-rogers.webp')).toBe(true);
    expect(isStaticAssetPathname('/about')).toBe(false);
  });

  it('detects known SPA document paths', () => {
    expect(isSpaDocumentPathname('/portfolio')).toBe(true);
    expect(isSpaDocumentPathname('/dashboard/todos')).toBe(true);
    expect(isSpaDocumentPathname('/does-not-exist')).toBe(false);
  });

  it('builds sitemap XML with expected routes and origin', () => {
    const xml = buildSitemapXml();
    expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    for (const path of MSS_SITEMAP_PATHS) {
      const loc = path === '/' ? `${MSS_SITE_ORIGIN}/` : `${MSS_SITE_ORIGIN}${path}`;
      expect(xml).toContain(`<loc>${loc}</loc>`);
    }
  });
});