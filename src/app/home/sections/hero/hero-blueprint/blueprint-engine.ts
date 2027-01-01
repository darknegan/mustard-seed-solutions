import {
  BLUEPRINT_DURATION,
  BLUEPRINT_STATIC_TIME,
  buildBlueprintMarkup,
  SCAN_BOTTOM,
  SCAN_TOP,
} from './blueprint-markup';

const clamp01 = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x);
const win = (t: number, a: number, b: number): number => clamp01((t - a) / (b - a));
const easeOutCubic = (x: number): number => 1 - Math.pow(1 - x, 3);
const easeOutQuart = (x: number): number => 1 - Math.pow(1 - x, 4);
const easeInOutCubic = (x: number): number =>
  x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const easeInOutSine = (x: number): number => -(Math.cos(Math.PI * x) - 1) / 2;

/** Chart bars: resting top edge and the shared baseline they grow from. */
const BAR_TOPS = [304, 294, 300, 284, 286] as const;
const BAR_BASE = 322;
/** The last bar climbs by this much once the visitor presses the button. */
const BAR_LIFT = 10;
const HERO_LINE_WIDTHS = [222, 190, 206, 160] as const;

/** Seconds at which the scan line turns the finished site back into a blueprint. */
const SCAN_START = 11.6;
const SCAN_END = 12.8;

const WIRE_IDS = ['guides', 'nav', 'hero', 'cta', 'visual', 'card-0', 'card-1', 'card-2'] as const;
type WireId = (typeof WIRE_IDS)[number];

export interface BlueprintElements {
  readonly grid: SVGElement;
  readonly dimW: SVGElement;
  readonly dimH: SVGElement;
  readonly marks: SVGElement;
  readonly surface: SVGElement;
  readonly frameSolid: SVGElement;
  readonly dividers: SVGElement;
  readonly nav: SVGElement;
  readonly hero: SVGElement;
  readonly heroEyebrow: SVGElement;
  readonly heroLines: readonly SVGElement[];
  readonly cta: SVGElement;
  readonly ctaPrimary: SVGElement;
  readonly visual: SVGElement;
  readonly bars: readonly SVGElement[];
  readonly trend: SVGElement;
  readonly trendDots: SVGElement;
  readonly trendEnd: SVGElement;
  readonly cards: readonly SVGElement[];
  readonly wires: Readonly<Record<WireId, SVGElement>>;
  readonly builtClip: SVGElement;
  readonly wireClip: SVGElement;
  readonly scan: SVGElement;
  readonly toast: SVGElement;
  readonly ripple: SVGElement;
  readonly cursor: SVGElement;
}

export interface BlueprintContext {
  readonly svg: SVGSVGElement;
  readonly els: BlueprintElements;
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

  const els: BlueprintElements = {
    grid: q('bp-grid'),
    dimW: q('bp-dim-w'),
    dimH: q('bp-dim-h'),
    marks: q('bp-marks'),
    surface: q('bp-surface'),
    frameSolid: q('bp-frame-solid'),
    dividers: q('bp-dividers'),
    nav: q('bp-nav'),
    hero: q('bp-hero'),
    heroEyebrow: q('bp-hero-eyebrow'),
    heroLines: HERO_LINE_WIDTHS.map((_, i) => q(`bp-hero-line-${i}`)),
    cta: q('bp-cta'),
    ctaPrimary: q('bp-cta-primary'),
    visual: q('bp-visual'),
    bars: BAR_TOPS.map((_, i) => q(`bp-bar-${i}`)),
    trend: q('bp-trend'),
    trendDots: q('bp-trend-dots'),
    trendEnd: q('bp-trend-end'),
    cards: [0, 1, 2].map((i) => q(`bp-card-${i}`)),
    wires: Object.fromEntries(WIRE_IDS.map((id) => [id, q(`bp-wire-${id}`)])) as Record<
      WireId,
      SVGElement
    >,
    builtClip: q('bp-built-clip'),
    wireClip: q('bp-wire-clip'),
    scan: q('bp-scan'),
    toast: q('bp-toast'),
    ripple: q('bp-ripple'),
    cursor: q('bp-cursor'),
  };

  return { svg, els };
}

/** Skips unchanged values so the long holds cause no repaint work. */
function setAttr(el: SVGElement, name: string, value: string): void {
  if (el.getAttribute(name) !== value) el.setAttribute(name, value);
}

function setNum(el: SVGElement, name: string, value: number): void {
  setAttr(el, name, value.toFixed(3));
}

function place(el: SVGElement, p: number, dx: number, dy: number): void {
  setNum(el, 'opacity', easeOutCubic(p));
  const k = 1 - easeOutQuart(p);
  setAttr(el, 'transform', `translate(${(dx * k).toFixed(2)} ${(dy * k).toFixed(2)})`);
}

function scaleAbout(el: SVGElement, cx: number, cy: number, scale: number): void {
  const x = (cx * (1 - scale)).toFixed(2);
  const y = (cy * (1 - scale)).toFixed(2);
  setAttr(el, 'transform', `translate(${x} ${y}) scale(${scale.toFixed(4)})`);
}

/**
 * One loop: blueprint → pieces build → finished site → a visitor presses the button,
 * the inquiry arrives and the chart climbs → a scan line returns it to blueprint.
 */
export function renderBlueprintFrame(ctx: BlueprintContext, timeSec: number): void {
  const t = ((timeSec % BLUEPRINT_DURATION) + BLUEPRINT_DURATION) % BLUEPRINT_DURATION;
  const { els } = ctx;

  // Build. Pieces stay in place once built; the scan clips them away at the end.
  const surfaceP = easeInOutSine(win(t, 0.3, 1.3));
  const navP = win(t, 0.7, 1.5);
  const heroP = win(t, 1.2, 2.5);
  const ctaP = win(t, 2.2, 3.0);
  const visualP = win(t, 2.5, 3.4);
  const cardPs = [0, 1, 2].map((i) => win(t, 3.0 + i * 0.18, 3.9 + i * 0.18));

  setNum(els.surface, 'opacity', surfaceP);
  setNum(els.frameSolid, 'opacity', surfaceP);
  setNum(els.dividers, 'opacity', surfaceP);

  place(els.nav, navP, 0, -12);
  setAttr(els.hero, 'opacity', heroP > 0 ? '1' : '0');
  place(els.heroEyebrow, win(t, 1.2, 1.8), -10, 0);
  els.heroLines.forEach((line, i) => {
    const p = easeOutQuart(win(t, 1.35 + i * 0.17, 2.0 + i * 0.17));
    setNum(line, 'width', HERO_LINE_WIDTHS[i] * p);
  });
  place(els.cta, ctaP, 0, 12);
  place(els.visual, visualP, 16, 0);
  els.cards.forEach((card, i) => place(card, cardPs[i], 0, 18));

  // Chart grows in, then its last bar climbs after the button press.
  const lift = BAR_LIFT * easeInOutCubic(win(t, 8.1, 9.0));
  els.bars.forEach((bar, i) => {
    const grow = easeOutQuart(win(t, 3.0 + i * 0.09, 3.7 + i * 0.09));
    const full = BAR_BASE - BAR_TOPS[i] + (i === BAR_TOPS.length - 1 ? lift : 0);
    setNum(bar, 'y', BAR_BASE - full * grow);
    setNum(bar, 'height', full * grow);
  });
  const trendP = easeInOutSine(win(t, 3.5, 4.2));
  const trendEndY = 282 - lift;
  setAttr(els.trend, 'd', `M396 300 L414 290 L432 296 L450 280 L468 ${trendEndY.toFixed(2)}`);
  setNum(els.trend, 'stroke-dashoffset', 1 - trendP);
  setAttr(els.trend, 'opacity', trendP > 0 ? '1' : '0');
  setNum(els.trendDots, 'opacity', trendP);
  setNum(els.trendEnd, 'cy', trendEndY);
  setNum(els.trendEnd, 'opacity', win(t, 4.05, 4.3));

  // Visitor: cursor arrives, presses the button, the inquiry lands.
  const move = easeInOutCubic(win(t, 6.0, 7.1));
  const press = Math.sin(Math.PI * win(t, 7.2, 7.55));
  const cursorX = 400 + (172 - 400) * move;
  const cursorY = 470 + (340 - 470) * move - 26 * Math.sin(Math.PI * move);
  setAttr(
    els.cursor,
    'transform',
    `translate(${cursorX.toFixed(2)} ${cursorY.toFixed(2)}) scale(${(1.1 - 0.14 * press).toFixed(3)})`,
  );
  setNum(els.cursor, 'opacity', win(t, 6.0, 6.35) * (1 - win(t, 8.9, 9.4)));
  scaleAbout(els.ctaPrimary, 146, 338, 1 - 0.06 * press);

  const rippleP = win(t, 7.35, 8.15);
  scaleAbout(els.ripple, 146, 338, 1 + 0.22 * easeOutCubic(rippleP));
  setNum(els.ripple, 'opacity', rippleP > 0 ? 0.9 * (1 - rippleP) : 0);

  const toastOut = easeInOutSine(win(t, 10.7, 11.2));
  place(els.toast, win(t, 7.7, 8.3) * (1 - toastOut), 0, 14);

  // Scan: everything above the line is blueprint, everything below is still the finished site.
  const scanning = t >= SCAN_START;
  const scanP = easeInOutSine(win(t, SCAN_START, SCAN_END));
  const scanY = SCAN_TOP + (SCAN_BOTTOM - SCAN_TOP) * scanP;
  setNum(els.builtClip, 'y', scanning ? scanY : 0);
  setNum(els.wireClip, 'height', scanning ? scanY : 640);
  setAttr(els.scan, 'transform', `translate(0 ${scanY.toFixed(2)})`);
  setNum(els.scan, 'opacity', scanning ? Math.min(win(scanP, 0, 0.06), 1 - win(scanP, 0.94, 1)) : 0);

  const ghost = (p: number): number => (scanning ? 1 : 1 - easeOutCubic(p));
  const wireLevels: Record<WireId, number> = {
    guides: ghost(win(t, 0.3, 1.3)),
    nav: ghost(navP),
    hero: ghost(heroP),
    cta: ghost(ctaP),
    visual: ghost(visualP),
    'card-0': ghost(cardPs[0]),
    'card-1': ghost(cardPs[1]),
    'card-2': ghost(cardPs[2]),
  };
  for (const id of WIRE_IDS) setNum(els.wires[id], 'opacity', wireLevels[id]);

  // Drafting marks are bright on the blueprint and step back once the site is built.
  const drafting = Math.max(1 - easeInOutSine(win(t, 3.4, 4.6)), scanP);
  for (const el of [els.dimW, els.dimH, els.marks]) setNum(el, 'opacity', 0.5 + 0.5 * drafting);
  setNum(els.grid, 'opacity', 0.65 + 0.35 * drafting);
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