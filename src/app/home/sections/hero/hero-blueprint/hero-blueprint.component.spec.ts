import { provideRouter } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { HeroBlueprintComponent } from './hero-blueprint.component';

describe('HeroBlueprintComponent', () => {
  let rafCallbacks: FrameRequestCallback[];
  let rafId: number;
  let rafSpy: ReturnType<typeof vi.fn>;
  let cancelSpy: ReturnType<typeof vi.fn>;
  const spies = { onIoDisconnect: vi.fn() };
  let ioCallback: ((entries: Partial<IntersectionObserverEntry>[]) => void) | null;
  let motionMatches: boolean;
  let motionChange: ((event: MediaQueryListEvent) => void) | null;

  beforeEach(async () => {
    rafCallbacks = [];
    rafId = 0;
    motionMatches = false;
    motionChange = null;
    spies.onIoDisconnect.mockClear();

    rafSpy = vi.fn((cb: FrameRequestCallback) => {
      rafCallbacks.push(cb);
      rafId += 1;
      return rafId;
    });
    cancelSpy = vi.fn();
    vi.stubGlobal('requestAnimationFrame', rafSpy);
    vi.stubGlobal('cancelAnimationFrame', cancelSpy);

    ioCallback = null;
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(cb: (entries: Partial<IntersectionObserverEntry>[]) => void) {
          ioCallback = cb;
        }
        observe(): void {
          ioCallback?.([{ isIntersecting: true }]);
        }
        disconnect(): void {
          spies.onIoDisconnect();
        }
      },
    );

    const matchMediaMock = vi.fn((query: string) => ({
      matches: motionMatches && query.includes('reduce'),
      media: query,
      addEventListener: vi.fn((_type: string, listener: (event: MediaQueryListEvent) => void) => {
        motionChange = listener;
      }),
      removeEventListener: vi.fn(),
    }));
    vi.stubGlobal('matchMedia', matchMediaMock);

    Object.defineProperty(document, 'hidden', { configurable: true, value: false });

    await TestBed.configureTestingModule({
      imports: [HeroBlueprintComponent],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  async function flushRunner(fixture: ReturnType<typeof TestBed.createComponent>): Promise<void> {
    fixture.detectChanges();
    await vi.waitFor(() => expect(rafSpy.mock.calls.length).toBeGreaterThan(0));
  }

  it('opens on the full dashed blueprint when motion is allowed', () => {
    const fixture = TestBed.createComponent(HeroBlueprintComponent);
    fixture.detectChanges();
    const attr = (id: string, name: string): number =>
      Number(fixture.nativeElement.querySelector(`#${id}`).getAttribute(name));
    for (const id of ['guides', 'nav', 'hero', 'cta', 'visual', 'card-0', 'card-1', 'card-2']) {
      expect(attr(`bp-wire-${id}`, 'opacity')).toBe(1);
    }
    expect(attr('bp-built-clip', 'y')).toBeGreaterThan(584);
    expect(attr('bp-scan', 'opacity')).toBe(0);
  });

  it('renders the finished site on first paint under reduced motion', () => {
    motionMatches = true;
    const fixture = TestBed.createComponent(HeroBlueprintComponent);
    fixture.detectChanges();
    const nav = fixture.nativeElement.querySelector('#bp-nav') as SVGGElement;
    expect(nav).toBeTruthy();
    expect(Number(nav.getAttribute('opacity'))).toBeGreaterThan(0.9);
  });

  it('keeps the finished hold frame under reduced motion after the runner loads', async () => {
    motionMatches = true;
    const fixture = TestBed.createComponent(HeroBlueprintComponent);
    await flushRunner(fixture);
    const nav = fixture.nativeElement.querySelector('#bp-nav') as SVGGElement;
    expect(Number(nav.getAttribute('opacity'))).toBeGreaterThan(0.9);
  });

  it('reacts to prefers-reduced-motion changes', async () => {
    motionMatches = false;
    const fixture = TestBed.createComponent(HeroBlueprintComponent);
    await flushRunner(fixture);

    motionMatches = true;
    motionChange?.({ matches: true } as MediaQueryListEvent);
    const nav = fixture.nativeElement.querySelector('#bp-nav') as SVGGElement;
    expect(Number(nav.getAttribute('opacity'))).toBeGreaterThan(0.9);
  });

  it('cleans up runner on destroy', async () => {
    motionMatches = false;
    const fixture = TestBed.createComponent(HeroBlueprintComponent);
    await flushRunner(fixture);

    await vi.waitFor(() => {
      expect((fixture.componentInstance as unknown as { runner: unknown }).runner).toBeTruthy();
    });
    fixture.destroy();
    expect(spies.onIoDisconnect).toHaveBeenCalled();
  });
});