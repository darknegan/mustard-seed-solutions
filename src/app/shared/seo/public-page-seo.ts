import {
  MSS_SITE_NAME,
  MSS_SITE_ORIGIN,
  normalizeSitePathname,
} from '../../../../shared/site-routing';

export interface PublicPageSeo {
  readonly description: string;
}

export const DEFAULT_PUBLIC_PAGE_SEO: PublicPageSeo = {
  description:
    'Faith-rooted web studio in Northwest Arkansas. Clear messaging, trustworthy design, and ongoing support for shops, churches, nonprofits, and other teams.',
};

export const PUBLIC_PAGE_SEO: Readonly<Record<string, PublicPageSeo>> = {
  '/': DEFAULT_PUBLIC_PAGE_SEO,
  '/about': {
    description:
      'Meet the developer behind Mustard Seed Solutions — faith-rooted websites and software for shops, churches, nonprofits, and teams in Northwest Arkansas and beyond.',
  },
  '/process': {
    description:
      'How Mustard Seed Solutions plans, builds, and launches websites — discovery, design, development, and launch with plain-language updates at every step.',
  },
  '/solutions': {
    description:
      'Website packages and monthly care plans for small businesses, churches, nonprofits, and teams — clear pricing, fast loads, and ongoing support.',
  },
  '/portfolio': {
    description:
      'Recent Mustard Seed Solutions projects — hospitality, events, and church websites built for trust, speed, and real-world results.',
  },
  '/privacy': {
    description: 'Privacy policy for mustard-seed-solutions.com and the Mustard Seed Solutions client portal.',
  },
  '/terms': {
    description: 'Terms of use for mustard-seed-solutions.com and the Mustard Seed Solutions client portal.',
  },
};

export const NOT_FOUND_PAGE_SEO: PublicPageSeo = {
  description: 'That page could not be found on Mustard Seed Solutions.',
};

export function canonicalUrlForPath(pathname: string): string {
  const path = normalizeSitePathname(pathname);
  return path === '/' ? `${MSS_SITE_ORIGIN}/` : `${MSS_SITE_ORIGIN}${path}`;
}

export function publicSeoForPath(pathname: string): PublicPageSeo | null {
  const path = normalizeSitePathname(pathname);
  return PUBLIC_PAGE_SEO[path] ?? null;
}

export function siteName(): string {
  return MSS_SITE_NAME;
}