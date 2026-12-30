import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  installBlueprintMarkup,
  prepareBlueprintContext,
  startBlueprintRunner,
} from './blueprint-engine';

describe('blueprint-engine runner', () => {
  let rafSpy: ReturnType<typeof vi.fn>;
  let rafCallbacks: FrameRequestCallback[];

  beforeEach(() => {
    if (typeof SVGPathElement !== 'undefined' && !SVGPathElement.prototype.getTotalLength) {
      SVGPathElement.prototype.getTotalLength = () => 1200;
    }

    vi.stubGlobal(
      'IntersectionObserver',
      class {
        observe(): void {}
        disconnect(): void {}
      },
    );

    rafCallbacks = [];
    rafSpy = vi.fn((cb: FrameRequestCallback) => {
      rafCallbacks.push(cb);
      return rafCallbacks.length;
    });
    vi.stubGlobal('requestAnimationFrame', rafSpy);
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
    vi.stubGlobal('matchMedia', vi.fn(() => ({
      matches: false,
      media: '',
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })));
    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('pauses on visibility hidden and resumes when visible again', () => {
    const host = document.createElement('div');
    installBlueprintMarkup(host);
    const svg = host.querySelector('svg')!;
    const ctx = prepareBlueprintContext(svg);
    startBlueprintRunner({
      container: host,
      ctx,
      initialTime: 7.6,
      reducedMotion: false,
    });

    const started = rafSpy.mock.calls.length;
    rafCallbacks.at(-1)?.(performance.now());
    expect(rafSpy.mock.calls.length).toBeGreaterThan(started);

    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
    const paused = rafSpy.mock.calls.length;
    rafCallbacks.at(-1)?.(performance.now());
    expect(rafSpy.mock.calls.length).toBe(paused);

    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
    document.dispatchEvent(new Event('visibilitychange'));
    expect(rafSpy.mock.calls.length).toBeGreaterThan(paused);
  });
});