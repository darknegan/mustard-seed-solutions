import { provideRouter } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { HeroComponent } from './hero';

describe('HeroComponent', () => {
  beforeEach(async () => {
    const matchMediaMock = vi.fn(() => ({
      matches: false,
      media: '',
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    vi.stubGlobal('matchMedia', matchMediaMock);
    window.matchMedia = matchMediaMock as unknown as typeof window.matchMedia;
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        observe(): void {}
        disconnect(): void {}
      },
    );
    vi.stubGlobal('requestAnimationFrame', vi.fn(() => 1));
    vi.stubGlobal('cancelAnimationFrame', vi.fn());

    await TestBed.configureTestingModule({
      imports: [HeroComponent],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('does not render autofocus on the primary CTA', () => {
    const fixture = TestBed.createComponent(HeroComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

    const primaryCta = el.querySelector('.hero__ctas .mss-btn-primary');
    expect(primaryCta).toBeTruthy();
    expect(primaryCta?.hasAttribute('autofocus')).toBe(false);
    expect(el.querySelector('p-button')).toBeNull();
  });

  it.each([
    [false, 1],
    [true, 0],
  ])('rotates the headline phrase only when motion is allowed (reduced: %s)', (matches, index) => {
    window.matchMedia = vi.fn(() => ({
      matches,
      media: '',
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })) as unknown as typeof window.matchMedia;
    vi.stubGlobal('matchMedia', window.matchMedia);
    vi.useFakeTimers();
    try {
      const fixture = TestBed.createComponent(HeroComponent);
      fixture.detectChanges();
      vi.advanceTimersByTime(3200 + 2600);
      fixture.detectChanges();
      const lines = [...fixture.nativeElement.querySelectorAll('.hero__phrase-line')];
      const active = lines.findIndex((l) => l.classList.contains('hero__phrase-line--active'));
      expect(active).toBe(index);
      fixture.destroy();
    } finally {
      vi.useRealTimers();
    }
  });
});
