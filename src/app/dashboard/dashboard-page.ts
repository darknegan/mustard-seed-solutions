import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  Injector,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { filter } from 'rxjs';

import { AuthService } from '@app/shared/services/auth.service';
import { TodosService } from '@app/shared/services/todos.service';

import {
  MOBILE_TABBAR_MEDIA_QUERY,
  scrollTabbarToUrl,
} from './dashboard-tabbar.util';

interface DashboardNavItem {
  readonly label: string;
  readonly shortLabel: string;
  readonly route: string;
  readonly icon: string;
  readonly todoBadge?: boolean;
}

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './dashboard-page.html',
  styleUrl: './dashboard-page.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardPageComponent {
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly todos = inject(TodosService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);

  protected readonly pageTitle = signal('Dashboard');
  protected readonly greeting = signal("Here's what's happening with your site today.");
  protected readonly mobileMenuOpen = signal(false);

  private readonly baseNavItems: readonly DashboardNavItem[] = [
    {
      label: 'Overview',
      shortLabel: 'Overview',
      route: '/dashboard',
      icon: 'pi pi-th-large',
    },
    {
      label: 'My Documents',
      shortLabel: 'Docs',
      route: '/dashboard/documents',
      icon: 'pi pi-folder',
    },
    {
      label: 'Todos',
      shortLabel: 'Todos',
      route: '/dashboard/todos',
      icon: 'pi pi-check-square',
      todoBadge: true,
    },
    {
      label: 'Request a Change',
      shortLabel: 'Change',
      route: '/dashboard/request-change',
      icon: 'pi pi-pencil',
    },
    {
      label: 'Report an Issue',
      shortLabel: 'Issue',
      route: '/dashboard/report-issue',
      icon: 'pi pi-flag-fill',
    },
  ];

  protected readonly navItems = computed((): readonly DashboardNavItem[] => {
    const user = this.auth.user();
    if (user?.role === 'admin') {
      return [
        ...this.baseNavItems,
        {
          label: 'Client tasks',
          shortLabel: 'Tasks',
          route: '/dashboard/admin/client-todos',
          icon: 'pi pi-list',
        },
        {
          label: 'Submitted design plans',
          shortLabel: 'Plans',
          route: '/dashboard/admin/design-planning-briefs',
          icon: 'pi pi-table',
        },
      ];
    }
    return this.baseNavItems;
  });

  protected readonly todoNavBadgeText = computed(() => {
    const n = this.todos.openCount();
    if (n < 1) {
      return '';
    }
    return n > 9 ? '9+' : String(n);
  });

  protected readonly avatarInitials = computed(() => {
    const user = this.auth.user();
    if (!user) {
      return '';
    }
    const first = user.firstName?.trim().charAt(0) ?? '';
    const last = user.lastName?.trim().charAt(0) ?? '';
    const combined = `${first}${last}`.toUpperCase();
    if (combined) {
      return combined;
    }
    return user.companyName?.trim().charAt(0).toUpperCase() ?? '';
  });

  protected readonly companyDisplay = computed(() => {
    const user = this.auth.user();
    if (!user) {
      return 'Client portal';
    }
    return user.companyName?.trim() || `${user.firstName} ${user.lastName}`.trim() || 'Client portal';
  });

  protected readonly siteHostDisplay = computed(() => {
    const user = this.auth.user();
    const company = user?.companyName?.trim();
    if (!company) {
      return 'Your site is live';
    }
    const slug = company.toLowerCase().replace(/[^a-z0-9]+/g, '');
    return slug ? `${slug}.com` : 'Your site is live';
  });

  constructor() {
    this.updatePageLabels();
    void this.todos.fetchSummary();

    this.router.events
      .pipe(
        takeUntilDestroyed(),
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      )
      .subscribe((event) => {
        this.updatePageLabels();
        this.mobileMenuOpen.set(false);
        void this.todos.fetchSummary();
        this.scheduleScrollActiveTabIntoView(event.urlAfterRedirects);
      });

    effect(() => {
      const count = this.navItems().length;
      if (count < 1) {
        return;
      }
      this.scheduleScrollActiveTabIntoView(this.router.url);
    });

    afterNextRender(() => {
      this.bindTabbarScrollUi();
      this.scheduleScrollActiveTabIntoView(this.router.url);
    });
  }

  protected navAriaLabel(item: DashboardNavItem): string | undefined {
    if (!item.todoBadge) {
      return undefined;
    }
    const n = this.todos.openCount();
    if (n < 1) {
      return undefined;
    }
    const suffix = n === 1 ? '1 open task' : `${n} open tasks`;
    return `Todos, ${suffix}`;
  }

  protected toggleMobileMenu(): void {
    this.mobileMenuOpen.update((open) => !open);
  }

  protected closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  protected signOut(): void {
    this.auth.logout();
  }

  private bindTabbarScrollUi(): void {
    const tabbar = document.querySelector('.dashboard__tabbar');
    if (!(tabbar instanceof HTMLElement)) {
      return;
    }

    const onTabbarScroll = (): void => {
      this.syncTabbarScrollCue();
    };
    tabbar.addEventListener('scroll', onTabbarScroll, { passive: true });

    let wasMobile = this.isMobileTabbarViewport();
    const mediaQuery = this.mobileTabbarMediaQuery();
    const onBreakpointChange = (): void => {
      const isMobile = this.isMobileTabbarViewport();
      if (isMobile && !wasMobile) {
        this.scheduleScrollActiveTabIntoView(this.router.url);
      }
      wasMobile = isMobile;
    };

    mediaQuery?.addEventListener('change', onBreakpointChange);

    this.destroyRef.onDestroy(() => {
      tabbar.removeEventListener('scroll', onTabbarScroll);
      mediaQuery?.removeEventListener('change', onBreakpointChange);
    });

    this.syncTabbarScrollCue();
  }

  private scheduleScrollActiveTabIntoView(url: string): void {
    afterNextRender(
      () => {
        requestAnimationFrame(() => {
          this.scrollActiveTabIntoView(url);
          requestAnimationFrame(() => {
            this.syncTabbarScrollCue();
          });
        });
      },
      { injector: this.injector },
    );
  }

  private scrollActiveTabIntoView(url: string): void {
    if (!this.isMobileTabbarViewport()) {
      return;
    }
    const tabbar = document.querySelector('.dashboard__tabbar');
    if (!(tabbar instanceof HTMLElement)) {
      return;
    }
    scrollTabbarToUrl(
      tabbar,
      url,
      this.navItems().map((item) => item.route),
      (element) => {
        element.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
      },
    );
  }

  private mobileTabbarMediaQuery(): MediaQueryList | null {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return null;
    }
    return window.matchMedia(MOBILE_TABBAR_MEDIA_QUERY);
  }

  private isMobileTabbarViewport(): boolean {
    return this.mobileTabbarMediaQuery()?.matches ?? false;
  }

  private syncTabbarScrollCue(): void {
    const tabbar = document.querySelector('.dashboard__tabbar');
    if (!(tabbar instanceof HTMLElement)) {
      return;
    }
    const scrollable = tabbar.scrollWidth > tabbar.clientWidth + 1;
    tabbar.classList.toggle('is-scrollable', scrollable);
    const atStart = tabbar.scrollLeft <= 2;
    const atEnd = tabbar.scrollLeft + tabbar.clientWidth >= tabbar.scrollWidth - 2;
    tabbar.classList.toggle('is-at-scroll-start', atStart);
    tabbar.classList.toggle('is-at-scroll-end', atEnd);
  }

  private updatePageLabels(): void {
    let route = this.router.routerState.snapshot.root;

    while (route.firstChild) {
      route = route.firstChild;
    }

    this.pageTitle.set(
      typeof route.data['portalTitle'] === 'string' ? route.data['portalTitle'] : 'Dashboard',
    );
    this.greeting.set(
      typeof route.data['portalGreeting'] === 'string'
        ? route.data['portalGreeting']
        : "Here's what's happening with your site today.",
    );
  }
}