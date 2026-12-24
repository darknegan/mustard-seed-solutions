import { buildSitemapXml } from '../shared/site-routing.js';

const SITEMAP_HEADERS: HeadersInit = {
  'content-type': 'application/xml; charset=utf-8',
  'cache-control': 'public, max-age=3600',
};

export function serveSitemapRequest(request: Request, siteUrl?: string): Response | null {
  const url = new URL(request.url);
  if (url.pathname !== '/sitemap.xml') {
    return null;
  }

  if (request.method === 'HEAD') {
    return new Response(null, { status: 200, headers: SITEMAP_HEADERS });
  }

  if (request.method === 'GET') {
    return new Response(buildSitemapXml(siteUrl), {
      status: 200,
      headers: SITEMAP_HEADERS,
    });
  }

  return null;
}