/** Longest-prefix match for dashboard tabbar routes (Overview is exact-only). */
export function resolveDashboardTabRoute(
  url: string,
  navRoutes: readonly string[],
): string {
  const normalized = normalizeAppPath(url);

  const sorted = [...navRoutes].sort((a, b) => b.length - a.length);
  for (const route of sorted) {
    if (normalized === route) {
      return route;
    }
    if (route !== '/dashboard' && normalized.startsWith(`${route}/`)) {
      return route;
    }
  }

  if (normalized === '/dashboard' || normalized.startsWith('/dashboard/')) {
    return '/dashboard';
  }

  return '/dashboard';
}

export function normalizeAppPath(url: string): string {
  const path = url.split(/[?#]/)[0];
  if (path.length > 1 && path.endsWith('/')) {
    return path.slice(0, -1);
  }
  return path;
}

export function normalizeRouterLinkHref(href: string): string {
  return normalizeAppPath(href);
}

export function findTabbarLinkForRoute(tabbar: HTMLElement, route: string): HTMLElement | null {
  for (const anchor of tabbar.querySelectorAll('a[data-route]')) {
    if (anchor instanceof HTMLElement && anchor.dataset['route'] === route) {
      return anchor;
    }
  }

  for (const anchor of tabbar.querySelectorAll('a')) {
    if (!(anchor instanceof HTMLAnchorElement)) {
      continue;
    }
    const href = anchor.getAttribute('href');
    if (href && normalizeRouterLinkHref(href) === route) {
      return anchor;
    }
    if (anchor.href) {
      const pathname = new URL(anchor.href, window.location.origin).pathname;
      if (normalizeAppPath(pathname) === route) {
        return anchor;
      }
    }
  }

  return null;
}

export type ScrollIntoViewFn = (element: Element) => void;

export function scrollTabbarToUrl(
  tabbar: HTMLElement | null,
  url: string,
  navRoutes: readonly string[],
  scrollIntoView: ScrollIntoViewFn,
): HTMLElement | null {
  if (!tabbar) {
    return null;
  }
  const route = resolveDashboardTabRoute(url, navRoutes);
  const link = findTabbarLinkForRoute(tabbar, route);
  if (!link) {
    return null;
  }
  scrollIntoView(link);
  return link;
}

export const MOBILE_TABBAR_MEDIA_QUERY = '(max-width: 1120px)';