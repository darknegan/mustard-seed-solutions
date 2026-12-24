export const MSS_SITE_ORIGIN = 'https://mustard-seed-solutions.com';
export const MSS_SITE_NAME = 'Mustard Seed Solutions';

/** Public marketing and legal routes included in `/sitemap.xml`. */
export const MSS_SITEMAP_PATHS = [
  '/',
  '/about',
  '/process',
  '/solutions',
  '/portfolio',
  '/privacy',
  '/terms',
] as const;

export type MssSitemapPath = (typeof MSS_SITEMAP_PATHS)[number];

export function normalizeSitePathname(pathname: string): string {
  if (!pathname || pathname === '/') {
    return '/';
  }
  return pathname.replace(/\/+$/, '') || '/';
}

const STATIC_ASSET_EXTENSIONS =
  /\.(avif|css|gif|html|ico|jpeg|jpg|js|json|map|mjs|png|svg|webp|woff2?|txt|xml)$/i;

export function isStaticAssetPathname(pathname: string): boolean {
  return STATIC_ASSET_EXTENSIONS.test(pathname);
}

/** Paths that should receive the SPA shell with HTTP 200 (not an exhaustive Angular route list). */
export function isSpaDocumentPathname(pathname: string): boolean {
  const path = normalizeSitePathname(pathname);
  if ((MSS_SITEMAP_PATHS as readonly string[]).includes(path)) {
    return true;
  }
  if (path === '/login' || path === '/reset-password') {
    return true;
  }
  if (path === '/dashboard' || path.startsWith('/dashboard/')) {
    return true;
  }
  return false;
}

export function resolveSitemapOrigin(siteUrl?: string): string {
  const trimmed = siteUrl?.trim();
  if (trimmed) {
    return trimmed.replace(/\/+$/, '');
  }
  return MSS_SITE_ORIGIN;
}

export function buildSitemapXml(siteUrl?: string): string {
  const origin = resolveSitemapOrigin(siteUrl);
  const urls = MSS_SITEMAP_PATHS.map((path) => {
    const loc = path === '/' ? `${origin}/` : `${origin}${path}`;
    return `  <url>\n    <loc>${loc}</loc>\n  </url>`;
  }).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}