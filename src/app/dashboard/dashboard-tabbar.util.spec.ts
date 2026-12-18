import {
  findTabbarLinkForRoute,
  resolveDashboardTabRoute,
  scrollTabbarToUrl,
} from './dashboard-tabbar.util';

describe('resolveDashboardTabRoute', () => {
  const adminRoutes = [
    '/dashboard',
    '/dashboard/documents',
    '/dashboard/todos',
    '/dashboard/request-change',
    '/dashboard/report-issue',
    '/dashboard/admin/client-todos',
    '/dashboard/admin/design-planning-briefs',
  ] as const;

  it('matches admin task routes on direct load URLs', () => {
    expect(resolveDashboardTabRoute('/dashboard/admin/client-todos', adminRoutes)).toBe(
      '/dashboard/admin/client-todos',
    );
    expect(
      resolveDashboardTabRoute('/dashboard/admin/design-planning-briefs', adminRoutes),
    ).toBe('/dashboard/admin/design-planning-briefs');
  });

  it('uses exact match for overview only', () => {
    expect(resolveDashboardTabRoute('/dashboard', adminRoutes)).toBe('/dashboard');
    expect(resolveDashboardTabRoute('/dashboard/onboarding/design-planning-brief', adminRoutes)).toBe(
      '/dashboard',
    );
  });

  it('strips query and hash', () => {
    expect(
      resolveDashboardTabRoute('/dashboard/todos?x=1#section', adminRoutes),
    ).toBe('/dashboard/todos');
  });
});

describe('scrollTabbarToUrl', () => {
  const adminRoutes = [
    '/dashboard',
    '/dashboard/admin/client-todos',
    '/dashboard/admin/design-planning-briefs',
  ] as const;

  function buildTabbar(): HTMLElement {
    const nav = document.createElement('nav');
    nav.className = 'dashboard__tabbar';
    for (const route of adminRoutes) {
      const anchor = document.createElement('a');
      anchor.dataset['route'] = route;
      anchor.textContent = route;
      nav.append(anchor);
    }
    document.body.append(nav);
    return nav;
  }

  afterEach(() => {
    document.body.replaceChildren();
  });

  it('scrolls the tab matched by data-route, not is-active', () => {
    const tabbar = buildTabbar();
    const overview = findTabbarLinkForRoute(tabbar, '/dashboard')!;
    const tasks = findTabbarLinkForRoute(tabbar, '/dashboard/admin/client-todos')!;
    overview.classList.add('is-active');

    const scrolled: Element[] = [];
    const target = scrollTabbarToUrl(
      tabbar,
      '/dashboard/admin/client-todos',
      adminRoutes,
      (el) => scrolled.push(el),
    );

    expect(target).toBe(tasks);
    expect(scrolled).toEqual([tasks]);
    expect(scrolled).not.toContain(overview);
  });

  it('scrolls overview when navigating from plans to dashboard root', () => {
    const tabbar = buildTabbar();
    const plans = findTabbarLinkForRoute(tabbar, '/dashboard/admin/design-planning-briefs')!;
    plans.classList.add('is-active');

    const scrolled: Element[] = [];
    const overview = scrollTabbarToUrl(
      tabbar,
      '/dashboard',
      adminRoutes,
      (el) => scrolled.push(el),
    );

    expect(overview).toBe(findTabbarLinkForRoute(tabbar, '/dashboard'));
    expect(scrolled[0]).toBe(overview);
    expect(scrolled).not.toContain(plans);
  });
});