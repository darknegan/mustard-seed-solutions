import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  BLUEPRINT_DURATION,
  BLUEPRINT_STATIC_TIME,
  installBlueprintMarkup,
  prepareBlueprintContext,
  renderBlueprintFrame,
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

describe('blueprint-engine timeline', () => {
  const PIECES = ['nav', 'hero', 'cta', 'visual', 'card-0', 'card-1', 'card-2'];

  function setup() {
    const host = document.createElement('div');
    const ctx = prepareBlueprintContext(installBlueprintMarkup(host));
    const num = (id: string, attr = 'opacity'): number =>
      Number(host.querySelector(`#${id}`)?.getAttribute(attr));
    return { host, num, at: (t: number): void => renderBlueprintFrame(ctx, t) };
  }

  it('rests on a complete site with no cursor or toast', () => {
    const { at, num } = setup();
    at(BLUEPRINT_STATIC_TIME);
    for (const id of PIECES) {
      expect(num(`bp-${id}`)).toBe(1);
      expect(num(`bp-wire-${id}`)).toBe(0);
    }
    for (const id of ['cursor', 'toast', 'ripple', 'scan']) expect(num(`bp-${id}`)).toBe(0);
  });

  it('always shows each piece as either built or outlined', () => {
    const { at, num } = setup();
    for (let t = 0; t < BLUEPRINT_DURATION; t += 0.1) {
      at(t);
      for (const id of PIECES) {
        expect(Math.max(num(`bp-${id}`), num(`bp-wire-${id}`))).toBeGreaterThan(0.45);
      }
    }
  });

  it('shows the inquiry toast and a taller last bar after the button press', () => {
    const { at, num } = setup();
    at(BLUEPRINT_STATIC_TIME);
    const before = num('bp-bar-4', 'height');
    at(9.5);
    expect(num('bp-toast')).toBe(1);
    expect(num('bp-bar-4', 'height')).toBeGreaterThan(before);
  });

  it('loops without a visible jump', () => {
    const { at, num } = setup();
    at(BLUEPRINT_DURATION - 0.001);
    expect(num('bp-built-clip', 'y')).toBeGreaterThan(584);
    for (const id of PIECES) expect(num(`bp-wire-${id}`)).toBe(1);
    at(0);
    for (const id of PIECES) {
      expect(num(`bp-${id}`)).toBe(0);
      expect(num(`bp-wire-${id}`)).toBe(1);
    }
  });
});
