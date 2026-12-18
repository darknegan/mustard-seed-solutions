import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { TestBed } from '@angular/core/testing';

import { AuthService } from '@app/shared/services/auth.service';
import { TodosService } from '@app/shared/services/todos.service';

import { DashboardPageComponent } from './dashboard-page';
import { MOBILE_TABBAR_MEDIA_QUERY } from './dashboard-tabbar.util';

interface MatchMediaMock {
  listeners: Array<() => void>;
  setMatches(matches: boolean): void;
}

function installMatchMediaMock(initialMobile: boolean): MatchMediaMock {
  let matches = initialMobile;
  const state: MatchMediaMock = {
    listeners: [],
    setMatches(nextMatches: boolean): void {
      matches = nextMatches;
      this.listeners.forEach((listener) => listener());
    },
  };

  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: (query: string): MediaQueryList => {
    const mobileQuery = query === MOBILE_TABBAR_MEDIA_QUERY;
    return {
      get matches(): boolean {
        return mobileQuery ? matches : false;
      },
      media: query,
      addEventListener: (_event: string, listener: () => void) => {
        if (mobileQuery) {
          state.listeners.push(listener);
        }
      },
      removeEventListener: (_event: string, listener: () => void) => {
        if (mobileQuery) {
          const index = state.listeners.indexOf(listener);
          if (index >= 0) {
            state.listeners.splice(index, 1);
          }
        }
      },
    } as MediaQueryList;
    },
  });

  return state;
}

async function flushAnimationFrames(): Promise<void> {
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => resolve());
    });
  });
}

type ScrollableDashboard = {
  scrollActiveTabIntoView(url: string): void;
  scheduleScrollActiveTabIntoView(url: string): void;
};

describe('DashboardPageComponent', () => {
  let matchMedia: MatchMediaMock;
  let scrollIntoViewSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    matchMedia = installMatchMediaMock(true);
    if (typeof Element.prototype.scrollIntoView !== 'function') {
      Element.prototype.scrollIntoView = (): void => undefined;
    }
    scrollIntoViewSpy = vi
      .spyOn(Element.prototype, 'scrollIntoView')
      .mockImplementation(() => undefined);

    await TestBed.configureTestingModule({
      imports: [DashboardPageComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: {
            user: () => ({
              role: 'admin',
              firstName: 'A',
              lastName: 'B',
              email: 'admin@example.com',
            }),
            signOut: () => undefined,
            logout: () => undefined,
          },
        },
        {
          provide: TodosService,
          useValue: {
            openCount: () => 2,
            fetchSummary: () => Promise.resolve(),
          },
        },
      ],
    }).compileComponents();
  });

  afterEach(() => {
    scrollIntoViewSpy?.mockRestore();
    vi.restoreAllMocks();
  });

  it('exposes seven admin nav tabs with data-route identifiers', () => {
    const fixture = TestBed.createComponent(DashboardPageComponent);
    fixture.detectChanges();
    const tabbar = fixture.nativeElement.querySelector('.dashboard__tabbar');
    expect(tabbar).toBeTruthy();
    expect(tabbar.querySelectorAll('a[data-route]').length).toBe(7);
  });

  it('scrolls the tasks tab on direct admin client-todos load without is-active', () => {
    const fixture = TestBed.createComponent(DashboardPageComponent);
    fixture.detectChanges();
    const tabbar = fixture.nativeElement.querySelector('.dashboard__tabbar');
    const tasksTab = tabbar.querySelector(
      'a[data-route="/dashboard/admin/client-todos"]',
    ) as HTMLElement;
    const overviewTab = tabbar.querySelector('a[data-route="/dashboard"]') as HTMLElement;
    overviewTab.classList.add('is-active');

    const component = fixture.componentInstance as unknown as ScrollableDashboard;
    scrollIntoViewSpy.mockClear();
    component.scrollActiveTabIntoView('/dashboard/admin/client-todos');

    expect(scrollIntoViewSpy.mock.instances.at(-1)).toBe(tasksTab);
  });

  it('scrolls overview when navigating from plans, not the stale is-active tab', () => {
    const fixture = TestBed.createComponent(DashboardPageComponent);
    fixture.detectChanges();
    const tabbar = fixture.nativeElement.querySelector('.dashboard__tabbar');
    const overviewTab = tabbar.querySelector('a[data-route="/dashboard"]') as HTMLElement;
    const plansTab = tabbar.querySelector(
      'a[data-route="/dashboard/admin/design-planning-briefs"]',
    ) as HTMLElement;
    plansTab.classList.add('is-active');

    const component = fixture.componentInstance as unknown as ScrollableDashboard;
    scrollIntoViewSpy.mockClear();
    component.scrollActiveTabIntoView('/dashboard');

    expect(scrollIntoViewSpy.mock.instances.at(-1)).toBe(overviewTab);
    expect(scrollIntoViewSpy.mock.instances.at(-1)).not.toBe(plansTab);
  });

  it('scrolls the active tab when crossing from desktop to mobile', async () => {
    matchMedia.setMatches(false);
    const fixture = TestBed.createComponent(DashboardPageComponent);
    fixture.detectChanges();

    const tabbar = fixture.nativeElement.querySelector('.dashboard__tabbar');
    const tasksTab = tabbar.querySelector(
      'a[data-route="/dashboard/admin/client-todos"]',
    ) as HTMLElement;

    const router = TestBed.inject(Router);
    vi.spyOn(router, 'url', 'get').mockReturnValue('/dashboard/admin/client-todos');

    scrollIntoViewSpy.mockClear();
    matchMedia.setMatches(true);
    await flushAnimationFrames();

    expect(
      scrollIntoViewSpy.mock.instances.some(
        (element: Element) => element === tasksTab,
      ),
    ).toBe(true);
  });
});