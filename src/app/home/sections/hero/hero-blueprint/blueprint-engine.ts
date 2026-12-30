import {
  BLUEPRINT_DURATION,
  BLUEPRINT_STATIC_TIME,
  buildBlueprintMarkup,
} from './blueprint-markup';

const clamp01 = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x);
const win = (t: number, a: number, b: number): number => clamp01((t - a) / (b - a));
const easeOutCubic = (x: number): number => 1 - Math.pow(1 - x, 3);
const easeOutQuart = (x: number): number => 1 - Math.pow(1 - x, 4);
const easeInOutCubic = (x: number): number =>
  x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const easeInOutSine = (x: number): number => -(Math.cos(Math.PI * x) - 1) / 2;

type EaseFn = (x: number) => number;

function env(
  t: number,
  inA: number,
  inB: number,
  outA: number,
  outB: number,
  inEase: EaseFn = easeOutQuart,
  outEase: EaseFn = easeInOutSine,
): number {
  if (t <= inA || t >= outB) return 0;
  if (t < inB) return inEase(win(t, inA, inB));
  if (t <= outA) return 1;
  return 1 - outEase(win(t, outA, outB));
}

interface DrawPath {
  readonly el: SVGGeometryElement;
  readonly len: number;
}

export interface BlueprintElements {
  readonly grid: SVGElement;
  readonly dimW: SVGElement;
  readonly dimH: SVGElement;
  readonly marks: SVGElement;
  readonly surface: SVGElement;
  readonly frameSolid: SVGElement;
  readonly dividers: SVGElement;
  readonly nav: SVGGElement;
  readonly hero: SVGGElement;
  readonly cta: SVGGElement;
  readonly visual: SVGGElement;
  readonly cards: readonly SVGGElement[];
}

export interface BlueprintContext {
  readonly svg: SVGSVGElement;
  readonly draws: Record<string, DrawPath>;
  readonly els: BlueprintElements;
}

function estimatePathLength(el: SVGGeometryElement): number {
  const box = 'getBBox' in el && typeof el.getBBox === 'function' ? el.getBBox() : null;
  if (box && box.width + box.height > 0) {
    return Math.max(400, 2 * (box.width + box.height));
  }
  return 1200;
}

export function installBlueprintMarkup(container: HTMLElement): SVGSVGElement {
  container.innerHTML = buildBlueprintMarkup();
  const svg = container.querySelector('svg');
  if (!svg) {
    throw new Error('Blueprint SVG missing after markup install');
  }
  return svg;
}

export function prepareBlueprintContext(svg: SVGSVGElement): BlueprintContext {
  const q = (id: string): SVGElement => {
    const el = svg.querySelector(`#${id}`);
    if (!el) {
      throw new Error(`Blueprint element #${id} not found`);
    }
    return el as SVGElement;
  };

  const drawIds = ['bp-frame', 'bp-g-nav', 'bp-g-hero', 'bp-g-split', 'bp-g-c1', 'bp-g-c2'] as const;
  const draws: Record<string, DrawPath> = {};
  for (const id of drawIds) {
    const el = q(id) as SVGGeometryElement;
    const len =
      typeof el.getTotalLength === 'function' ? el.getTotalLength() : estimatePathLength(el);
    el.style.strokeDasharray = String(len);
    draws[id] = { el, len };
  }

  const els: BlueprintElements = {
    grid: q('bp-grid'),
    dimW: q('bp-dim-w'),
    dimH: q('bp-dim-h'),
    marks: q('bp-marks'),
    surface: q('bp-surface'),
    frameSolid: q('bp-frame-solid'),
    dividers: q('bp-dividers'),
    nav: q('bp-nav') as SVGGElement,
    hero: q('bp-hero') as SVGGElement,
    cta: q('bp-cta') as SVGGElement,
    visual: q('bp-visual') as SVGGElement,
    cards: [0, 1, 2].map((i) => q(`bp-card-${i}`) as SVGGElement),
  };

  return { svg, draws, els };
}

function setDraw(ctx: BlueprintContext, id: string, p: number, baseDash?: string): void {
  const draw = ctx.draws[id];
  const v = clamp01(p);
  if (baseDash) draw.el.style.strokeDasharray = baseDash;
  draw.el.style.strokeDashoffset = String(draw.len * (1 - v));
  draw.el.style.opacity = v > 0.002 ? '1' : '0';
}

function place(el: SVGGElement, p: number, dx: number, dy: number): void {
  const v = clamp01(p);
  el.setAttribute('opacity', Math.min(1, v * 1.6).toFixed(3));
  const k = 1 - easeOutCubic(v);
  el.setAttribute('transform', `translate(${(dx * k).toFixed(2)} ${(dy * k).toFixed(2)})`);
}

export function renderBlueprintFrame(ctx: BlueprintContext, timeSec: number): void {
  const t = ((timeSec % BLUEPRINT_DURATION) + BLUEPRINT_DURATION) % BLUEPRINT_DURATION;
  const { draws, els } = ctx;

  const frameP = 0.42 + 0.58 * env(t, 0.0, 1.5, 10.6, 11.98, easeInOutCubic, easeInOutSine);
  setDraw(ctx, 'bp-frame', frameP);
  setDraw(ctx, 'bp-g-nav', env(t, 0.7, 1.7, 10.3, 11.6, easeInOutCubic));
  setDraw(ctx, 'bp-g-hero', env(t, 0.9, 1.9, 10.2, 11.5, easeInOutCubic));
  setDraw(ctx, 'bp-g-split', env(t, 1.1, 1.9, 10.1, 11.4, easeInOutCubic));
  setDraw(ctx, 'bp-g-c1', env(t, 1.25, 1.95, 10.0, 11.3, easeInOutCubic));
  setDraw(ctx, 'bp-g-c2', env(t, 1.4, 2.1, 9.9, 11.2, easeInOutCubic));

  const dimP = env(t, 1.0, 2.0, 10.0, 11.5, easeOutCubic, easeInOutSine);
  els.dimW.setAttribute('opacity', dimP.toFixed(3));
  els.dimH.setAttribute('opacity', env(t, 1.2, 2.2, 10.0, 11.5, easeOutCubic, easeInOutSine).toFixed(3));
  els.marks.setAttribute('opacity', env(t, 1.4, 2.2, 10.2, 11.6, easeOutCubic, easeInOutSine).toFixed(3));

  const guideFade = env(t, 2.0, 2.6, 5.6, 6.6, easeOutCubic, easeInOutSine);
  const guideBack = env(t, 9.4, 10.3, 11.2, 11.9, easeOutCubic, easeInOutSine);
  const guideLevel = Math.max(0.42 + 0.58 * (1 - guideFade), guideBack);
  for (const id of ['bp-g-nav', 'bp-g-hero', 'bp-g-split', 'bp-g-c1', 'bp-g-c2'] as const) {
    draws[id].el.style.strokeOpacity = (0.55 * guideLevel).toFixed(3);
  }
  els.dimW.style.opacity = '';

  const solidP = env(t, 1.9, 2.9, 10.2, 11.6, easeInOutCubic, easeInOutSine);
  els.frameSolid.setAttribute('opacity', solidP.toFixed(3));
  draws['bp-frame'].el.style.strokeOpacity = (1 - 0.85 * solidP).toFixed(3);
  els.surface.setAttribute('opacity', env(t, 2.0, 3.0, 10.0, 11.5, easeOutCubic, easeInOutSine).toFixed(3));
  els.dividers.setAttribute('opacity', env(t, 2.3, 3.2, 9.8, 11.2, easeOutCubic, easeInOutSine).toFixed(3));

  place(els.nav, env(t, 2.4, 3.4, 9.7, 11.0), 0, -22);
  place(els.hero, env(t, 2.8, 3.9, 9.55, 10.9), -34, 0);
  place(els.cta, env(t, 3.3, 4.3, 9.4, 10.8), 0, 20);
  place(els.visual, env(t, 3.6, 4.7, 9.3, 10.7), 34, 0);
  place(els.cards[0], env(t, 4.1, 5.1, 9.15, 10.6), 0, 26);
  place(els.cards[1], env(t, 4.35, 5.35, 9.05, 10.5), 0, 26);
  place(els.cards[2], env(t, 4.6, 5.6, 8.95, 10.4), 0, 26);

  els.grid.setAttribute('opacity', (0.35 + 0.3 * solidP).toFixed(3));
}

export interface BlueprintRunnerOptions {
  readonly container: HTMLElement;
  readonly ctx: BlueprintContext;
  readonly initialTime?: number;
  readonly reducedMotion: boolean;
  readonly onReducedMotionChange?: (reduced: boolean) => void;
  /** First paint already rendered {@link BLUEPRINT_STATIC_TIME}; skip an extra seek before rAF. */
  readonly staticHoldPainted?: boolean;
}

export interface BlueprintRunner {
  readonly seek: (timeSec: number) => void;
  readonly destroy: () => void;
}

export function startBlueprintRunner(options: BlueprintRunnerOptions): BlueprintRunner {
  const { container, ctx } = options;
  let reducedMotion = options.reducedMotion;
  let raf = 0;
  let running = false;
  let visible = true;
  let tabActive = typeof document !== 'undefined' ? !document.hidden : true;
  let startTs = 0;
  let pausedAt = options.initialTime ?? 0;

  const render = (timeSec: number): void => {
    renderBlueprintFrame(ctx, timeSec);
  };

  const tick = (now: number): void => {
    if (!running) return;
    if (!startTs) startTs = now - pausedAt * 1000;
    const t = ((now - startTs) / 1000) % BLUEPRINT_DURATION;
    pausedAt = t;
    render(t);
    raf = requestAnimationFrame(tick);
  };

  const syncHostState = (): void => {
    const host = container.closest('app-hero-blueprint');
    host?.setAttribute('data-blueprint-paused', running ? 'false' : 'true');
  };

  const start = (): void => {
    if (reducedMotion || running || !visible || !tabActive) return;
    running = true;
    startTs = 0;
    raf = requestAnimationFrame(tick);
    syncHostState();
  };

  const stop = (): void => {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    syncHostState();
  };

  const seek = (timeSec: number): void => {
    stop();
    pausedAt = ((timeSec % BLUEPRINT_DURATION) + BLUEPRINT_DURATION) % BLUEPRINT_DURATION;
    render(pausedAt);
    syncHostState();
  };

  const io =
    typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(
          (entries) => {
            visible = entries[0]?.isIntersecting ?? false;
            if (visible) {
              start();
            } else {
              stop();
            }
          },
          { threshold: 0.05 },
        )
      : null;
  io?.observe(container);

  const onVis = (): void => {
    tabActive = !document.hidden;
    if (tabActive) {
      start();
    } else {
      stop();
    }
  };
  document.addEventListener('visibilitychange', onVis);

  let motionMq: MediaQueryList | null = null;
  const onMotion = (event: MediaQueryListEvent): void => {
    reducedMotion = event.matches;
    options.onReducedMotionChange?.(reducedMotion);
    if (reducedMotion) {
      stop();
      seek(BLUEPRINT_STATIC_TIME);
    } else {
      seek(pausedAt);
      start();
    }
  };
  if (typeof globalThis.matchMedia === 'function') {
    motionMq = globalThis.matchMedia('(prefers-reduced-motion: reduce)');
    motionMq.addEventListener('change', onMotion);
  }

  const staticHoldPainted =
    options.staticHoldPainted === true && pausedAt === BLUEPRINT_STATIC_TIME;

  if (reducedMotion) {
    if (!staticHoldPainted) {
      seek(BLUEPRINT_STATIC_TIME);
    } else {
      syncHostState();
    }
  } else if (staticHoldPainted) {
    syncHostState();
    start();
  } else {
    seek(pausedAt);
    start();
  }

  (container as HTMLElement & { __bpSeek?: (t: number) => void }).__bpSeek = seek;

  return {
    seek,
    destroy: (): void => {
      stop();
      delete (container as HTMLElement & { __bpSeek?: (t: number) => void }).__bpSeek;
      io?.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      motionMq?.removeEventListener('change', onMotion);
      container.closest('app-hero-blueprint')?.removeAttribute('data-blueprint-paused');
    },
  };
}

export { BLUEPRINT_DURATION, BLUEPRINT_STATIC_TIME };