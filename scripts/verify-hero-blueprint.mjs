/**
 * Hero blueprint verification: preview vs live, multi-viewport browser checks, perf medians.
 * Usage: PREVIEW_URL=https://... node scripts/verify-hero-blueprint.mjs
 */
import { chromium } from 'playwright';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

const OUT = '/opt/cursor/artifacts/mss-hero-blueprint';
const PREVIEW = process.env.PREVIEW_URL;
const LIVE = 'https://mustard-seed-solutions.com';
const PROTOTYPE_DESKTOP = '/cursor/stores/bot/mss-design-system/hero-animation-v7/take-a-blueprint/take-a-blueprint-desktop.png';

const VIEWPORTS = [
  { label: 'desktop-1440x900', width: 1440, height: 900 },
  { label: 'phone-390x844', width: 390, height: 844 },
  { label: 'phone-360x740', width: 360, height: 740 },
  { label: 'tablet-1280x720', width: 1280, height: 720 },
];

const LOOP_SAMPLE_TIMES = [0, 1.5, 3.5, 5.5, 7.6, 9.5, 11.5];

function median(nums) {
  const a = nums.filter((n) => n != null && Number.isFinite(n)).sort((x, y) => x - y);
  if (!a.length) return null;
  const m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
}

async function installPerfObservers(context) {
  await context.addInitScript(() => {
    window.__perf = { lcp: null, cls: 0, fcp: null, longTasks: 0, tbt: 0 };
    try {
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) {
          if (e.entryType === 'largest-contentful-paint') {
            window.__perf.lcp = e.startTime;
          }
        }
      }).observe({ type: 'largest-contentful-paint', buffered: true });
    } catch {
      /* unsupported */
    }
    try {
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) {
          if (!e.hadRecentInput) window.__perf.cls += e.value;
        }
      }).observe({ type: 'layout-shift', buffered: true });
    } catch {
      /* unsupported */
    }
    try {
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) {
          if (e.duration > 50) {
            window.__perf.longTasks += 1;
            window.__perf.tbt += e.duration - 50;
          }
        }
      }).observe({ type: 'longtask', buffered: true });
    } catch {
      /* unsupported */
    }
    window.addEventListener('DOMContentLoaded', () => {
      const fcp = performance.getEntriesByType('paint').find((p) => p.name === 'first-contentful-paint');
      if (fcp) window.__perf.fcp = fcp.startTime;
    });
  });
}

async function collectJsBytes(page, baseUrl) {
  const responses = [];
  page.on('response', (res) => {
    const url = res.url();
    if (url.startsWith(baseUrl) && url.endsWith('.js')) {
      responses.push({ url, req: res.request().resourceType() });
    }
  });
  await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
  const chunks = [];
  for (const r of responses) {
    try {
      const body = await (await page.request.get(r.url)).body();
      const name = path.basename(new URL(r.url).pathname);
      chunks.push({ name, url: r.url, gzipBytes: gzipSync(body).length, rawBytes: body.length });
    } catch {
      /* skip */
    }
  }
  const main = chunks.find((c) => c.name.startsWith('main-')) ?? null;
  const lazy = chunks.filter((c) => c.name.includes('blueprint') || c.name.includes('chunk-'));
  const blueprint = chunks.filter((c) => !c.name.startsWith('main-') && c.name.startsWith('chunk-'));
  return { main, lazyChunks: blueprint, all: chunks };
}

async function perfRun(browser, url, vp, runIndex) {
  const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
  await installPerfObservers(context);
  const page = await context.newPage();
  const client = await context.newCDPSession(page);
  await client.send('Emulation.setCPUThrottlingRate', { rate: 4 });

  await page.goto(`${url}/`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);

  const fps = await page.evaluate(async () => {
    const frames = [];
    const start = performance.now();
    await new Promise((resolve) => {
      const tick = (now) => {
        frames.push(now);
        if (now - start < 10000) requestAnimationFrame(tick);
        else resolve(null);
      };
      requestAnimationFrame(tick);
    });
    const deltas = frames.slice(1).map((t, i) => t - frames[i]);
    const avgDelta = deltas.reduce((a, b) => a + b, 0) / Math.max(1, deltas.length);
    return 1000 / avgDelta;
  });

  const perf = await page.evaluate(() => {
    const bufferedLcp = performance.getEntriesByType('largest-contentful-paint').at(-1);
    const paint = performance.getEntriesByType('paint');
    const fcpEntry = paint.find((p) => p.name === 'first-contentful-paint');
    const p = window.__perf ?? {};
    return {
      lcp: p.lcp ?? bufferedLcp?.startTime ?? null,
      cls: p.cls ?? 0,
      fcp: p.fcp ?? fcpEntry?.startTime ?? null,
      longTasks: p.longTasks ?? 0,
      tbt: p.tbt ?? 0,
    };
  });

  await context.close();
  return { runIndex, fps, ...perf };
}

async function browserChecks(browser, baseUrl, vp) {
  const context = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    recordVideo: vp.label.includes('390') || vp.label.includes('1440')
      ? { dir: OUT, size: { width: vp.width, height: vp.height } }
      : undefined,
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });

  await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
  await page.screenshot({ path: path.join(OUT, `${vp.label}-static-first-paint.png`) });

  await page.waitForTimeout(3500);
  await page.screenshot({ path: path.join(OUT, `${vp.label}-mid-build.png`) });

  await page.waitForTimeout(4800);
  await page.screenshot({ path: path.join(OUT, `${vp.label}-finished-hold.png`) });

  await page.waitForFunction(() => document.querySelector('.hero-blueprint__stage')?.__bpSeek);
  const clipSamples = [];
  for (const t of LOOP_SAMPLE_TIMES) {
    await page.evaluate((sec) => {
      const stage = document.querySelector('.hero-blueprint__stage');
      stage?.__bpSeek?.(sec);
    }, t);
    await page.waitForTimeout(80);
    const clip = await page.evaluate(() => {
      const stage = document.querySelector('.hero-blueprint__stage');
      const svg = stage?.querySelector('.mss-hero-svg');
      if (!stage || !svg) return { ok: false, reason: 'missing stage/svg' };
      const sr = stage.getBoundingClientRect();
      const r = svg.getBoundingClientRect();
      return {
        ok:
          r.left >= sr.left - 1 &&
          r.right <= sr.right + 1 &&
          r.top >= sr.top - 1 &&
          r.bottom <= sr.bottom + 1,
        rect: { left: r.left, top: r.top, right: r.right, bottom: r.bottom },
        stage: { left: sr.left, top: sr.top, right: sr.right, bottom: sr.bottom },
      };
    });
    clipSamples.push({ t, ...clip });
    await page.screenshot({ path: path.join(OUT, `${vp.label}-loop-t${String(t).replace('.', '_')}s.png`) });
  }

  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(200);
  const loopStart = Date.now();
  await page.waitForTimeout(12000);

  const overflow = await page.evaluate(() => ({
    sw: document.documentElement.scrollWidth,
    cw: document.documentElement.clientWidth,
  }));

  const ctas = await page.evaluate(() => {
    const vh = window.innerHeight;
    return [...document.querySelectorAll('.hero__ctas a')].map((n) => {
      const r = n.getBoundingClientRect();
      return {
        text: n.textContent?.trim(),
        bottom: r.bottom,
        inView: r.bottom <= vh && r.top >= 0,
      };
    });
  });

  const video = page.video();
  await page.close();
  if (video) {
    await video.saveAs(path.join(OUT, `${vp.label}-loop.webm`));
  }

  await context.close();

  return {
    label: vp.label,
    errors,
    overflowOk: overflow.sw === overflow.cw,
    overflow,
    ctas,
    clipSamples,
    loopRecordedMs: Date.now() - loopStart,
  };
}

async function reducedMotionCheck(browser, baseUrl) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: path.join(OUT, 'phone-reduced-motion-still.png') });
  const navOpacity = await page.evaluate(() => document.querySelector('#bp-nav')?.getAttribute('opacity'));
  await context.close();
  return { navOpacity };
}

async function offscreenPauseCheck(browser, baseUrl) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => document.querySelector('app-hero-blueprint')?.getAttribute('data-blueprint-paused') === 'false');
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(600);
  const paused = await page.evaluate(() => {
    const host = document.querySelector('app-hero-blueprint');
    return host?.getAttribute('data-blueprint-paused') === 'true';
  });
  await context.close();
  return { paused };
}

async function comparisonMontage(browser, previewUrl) {
  const protoPath = PROTOTYPE_DESKTOP;
  let protoBuf;
  try {
    protoBuf = await readFile(protoPath);
  } catch {
    return { skipped: 'prototype png missing' };
  }

  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto(previewUrl + '/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(7600);
  const previewShot = path.join(OUT, 'compare-preview-desktop-finished.png');
  await page.screenshot({ path: previewShot, fullPage: false });

  const montagePage = await context.newPage();
  await montagePage.setContent(`
    <style>body{margin:0;background:#111;display:flex;gap:0;font-family:system-ui}
    img{display:block;width:720px;height:auto}
    .label{position:absolute;top:8px;color:#fff;font-size:14px;font-weight:600;padding:4px 8px;background:rgba(0,0,0,.6)}
    .col{position:relative}</style>
    <div class="col"><span class="label">Prototype</span><img id="proto"/></div>
    <div class="col"><span class="label">Preview</span><img id="prev"/></div>
  `);
  const prevBuf = await readFile(previewShot);
  await montagePage.evaluate(
    ([proto, prev]) => {
      document.getElementById('proto').src = 'data:image/png;base64,' + proto;
      document.getElementById('prev').src = 'data:image/png;base64,' + prev;
    },
    [protoBuf.toString('base64'), (await readFile(previewShot)).toString('base64')],
  );
  await montagePage.waitForTimeout(300);
  await montagePage.screenshot({ path: path.join(OUT, 'compare-desktop-side-by-side.png'), fullPage: true });
  await context.close();
  return { previewShot };
}

async function main() {
  if (!PREVIEW) {
    console.error('Set PREVIEW_URL to the Cloudflare branch preview origin.');
    process.exit(1);
  }

  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch();

  const checks = [];
  for (const vp of VIEWPORTS) {
    checks.push(await browserChecks(browser, PREVIEW, vp));
  }

  const reduced = await reducedMotionCheck(browser, PREVIEW);
  const offscreen = await offscreenPauseCheck(browser, PREVIEW);
  const comparison = await comparisonMontage(browser, PREVIEW);

  const perfRuns = { preview: {}, live: {} };
  for (const [site, url] of [
    ['preview', PREVIEW],
    ['live', LIVE],
  ]) {
    for (const vp of [
      { key: 'd1440', width: 1440, height: 900 },
      { key: 'm390', width: 390, height: 844 },
    ]) {
      const runs = [];
      for (let i = 0; i < 3; i++) {
        runs.push(await perfRun(browser, url, vp, i));
        await new Promise((r) => setTimeout(r, 500));
      }
      perfRuns[site][vp.key] = {
        runs,
        median: {
          lcp: median(runs.map((r) => r.lcp)),
          cls: median(runs.map((r) => r.cls)),
          fcp: median(runs.map((r) => r.fcp)),
          longTasks: median(runs.map((r) => r.longTasks)),
          tbt: median(runs.map((r) => r.tbt)),
          fps: median(runs.map((r) => r.fps)),
        },
      };
    }
  }

  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const previewJs = await collectJsBytes(page, PREVIEW);
  const liveJs = await collectJsBytes(page, LIVE);
  await ctx.close();

  const report = {
    previewUrl: PREVIEW,
    liveUrl: LIVE,
    checks,
    reducedMotion: reduced,
    offscreenPause: offscreen,
    comparison,
    perfRuns,
    jsGzipBytes: { preview: previewJs, live: liveJs },
    generatedAt: new Date().toISOString(),
  };

  await writeFile(path.join(OUT, 'report.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  await browser.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});