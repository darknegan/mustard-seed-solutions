/** v7 Take A blueprint — inline SVG markup (dependency-free). */

export const BLUEPRINT_DURATION = 12.0;
export const BLUEPRINT_STATIC_TIME = 7.6;

const FX = 64;
const FY = 84;
const FW = 472;
const FH = 500;
const CH = 26;
const FR = FX + FW;
const FB = FY + FH;
const framePath = `M${FX + CH} ${FY} H${FR - CH} L${FR} ${FY + CH} V${FB - CH} L${FR - CH} ${FB} H${FX + CH} L${FX} ${FB - CH} V${FY + CH} Z`;

const NAV_Y = 150;
const HERO_B = 372;
const SPLIT_X = 330;
const CARD_Y = 392;
const CARD_H = 168;
const CARDS = [84, 236, 388] as const;
const CARD_W = 128;

function chamferRect(x: number, y: number, w: number, h: number, c: number): string {
  return `M${x + c} ${y} H${x + w - c} L${x + w} ${y + c} V${y + h - c} L${x + w - c} ${y + h} H${x + c} L${x} ${y + h - c} V${y + c} Z`;
}

function hexPts(cx: number, cy: number, r: number): string {
  return Array.from({ length: 6 }, (_, k) => {
    const a = (Math.PI / 180) * (60 * k - 30);
    return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
  }).join(' ');
}

function cross(x: number, y: number, s = 7): string {
  return `<path d="M${x - s} ${y} H${x + s} M${x} ${y - s} V${y + s}"/>`;
}

function dimH(x1: number, x2: number, y: number): string {
  return `<path d="M${x1} ${y} H${x2} M${x1} ${y - 7} V${y + 7} M${x2} ${y - 7} V${y + 7}"/>`;
}

function dimV(y1: number, y2: number, x: number): string {
  return `<path d="M${x} ${y1} V${y2} M${x - 7} ${y1} H${x + 7} M${x - 7} ${y2} H${x + 7}"/>`;
}

export function buildBlueprintMarkup(): string {
  const cards = CARDS.map((x, i) => {
    const accent = i === 1 ? '#F59E0B' : '#38BDF8';
    const icon =
      i === 0
        ? `<rect x="${x + 22}" y="${CARD_Y + 28}" width="32" height="32" rx="4" fill="none" stroke="#38BDF8" stroke-width="3"/>
         <rect x="${x + 31}" y="${CARD_Y + 37}" width="14" height="14" rx="2" fill="#7DD3FC"/>`
        : i === 1
          ? `<g fill="url(#bpOrange)"><rect x="${x + 22}" y="${CARD_Y + 44}" width="9" height="16" rx="2"/><rect x="${x + 35}" y="${CARD_Y + 34}" width="9" height="26" rx="2"/><rect x="${x + 48}" y="${CARD_Y + 26}" width="9" height="34" rx="2"/></g>`
          : `<polygon points="${hexPts(x + 38, CARD_Y + 44, 19)}" fill="#0A1428" stroke="#7DD3FC" stroke-width="3" stroke-linejoin="round"/>
           <circle cx="${x + 38}" cy="${CARD_Y + 44}" r="6" fill="#7DD3FC"/>`;
    return `<g id="bp-card-${i}" opacity="0">
      <path d="${chamferRect(x, CARD_Y, CARD_W, CARD_H, 14)}" fill="#0E1A30" stroke="#38BDF8" stroke-opacity="0.42" stroke-width="2"/>
      <path d="M${x + 14} ${CARD_Y} H${x + 58}" stroke="${accent}" stroke-width="4" stroke-linecap="round"/>
      ${icon}
      <rect x="${x + 20}" y="${CARD_Y + 86}" width="84" height="11" rx="5.5" fill="#E2E8F0"/>
      <rect x="${x + 20}" y="${CARD_Y + 108}" width="62" height="8" rx="4" fill="#7DD3FC" fill-opacity="0.6"/>
      <rect x="${x + 20}" y="${CARD_Y + 128}" width="88" height="8" rx="4" fill="#38BDF8" fill-opacity="0.28"/>
    </g>`;
  }).join('');

  return `<svg class="mss-hero-svg" viewBox="14 30 572 580" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="bpSurface" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#101C34"/>
      <stop offset="100%" stop-color="#0A1222"/>
    </linearGradient>
    <linearGradient id="bpSky" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#7DD3FC"/>
      <stop offset="100%" stop-color="#0EA5E9"/>
    </linearGradient>
    <linearGradient id="bpOrange" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FBBF24"/>
      <stop offset="50%" stop-color="#F59E0B"/>
      <stop offset="100%" stop-color="#EA580C"/>
    </linearGradient>
    <pattern id="bpGrid" width="32" height="32" patternUnits="userSpaceOnUse">
      <path d="M32 0H0V32" stroke="#38BDF8" stroke-opacity="0.07" stroke-width="1"/>
    </pattern>
    <clipPath id="bpClip"><path d="${framePath}"/></clipPath>
  </defs>
    <rect id="bp-grid" x="0" y="0" width="600" height="640" fill="url(#bpGrid)" opacity="0.5"/>
  <g id="bp-lines" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path id="bp-frame" d="${framePath}" stroke="#7DD3FC" stroke-width="3"/>
    <g stroke="#38BDF8" stroke-width="1.6" stroke-dasharray="7 7" stroke-opacity="0.55">
      <path id="bp-g-nav" d="M${FX} ${NAV_Y} H${FR}"/>
      <path id="bp-g-hero" d="M${FX} ${HERO_B} H${FR}"/>
      <path id="bp-g-split" d="M${SPLIT_X} ${NAV_Y} V${HERO_B}"/>
      <path id="bp-g-c1" d="M226 ${HERO_B} V${FB}"/>
      <path id="bp-g-c2" d="M374 ${HERO_B} V${FB}"/>
    </g>
    <g stroke="#7DD3FC" stroke-width="1.6" stroke-opacity="0.8">
      <g id="bp-dim-w">${dimH(FX, FR, 52)}<path d="M${FX} ${FY - 6} V44 M${FR} ${FY - 6} V44" stroke-opacity="0.45"/></g>
      <g id="bp-dim-h">${dimV(FY, FB, 36)}<path d="M${FX - 6} ${FY} H28 M${FX - 6} ${FB} H28" stroke-opacity="0.45"/></g>
    </g>
    <g id="bp-marks" stroke="#7DD3FC" stroke-width="1.8" stroke-opacity="0.75">
      ${cross(FX, FY)}${cross(FR, FY)}${cross(FR, FB)}${cross(FX, FB)}
    </g>
  </g>
  <g clip-path="url(#bpClip)">
    <path id="bp-surface" d="${framePath}" fill="url(#bpSurface)" opacity="0"/>
  </g>
  <path id="bp-frame-solid" d="${framePath}" fill="none" stroke="#38BDF8" stroke-width="3.2" stroke-linejoin="round" opacity="0"/>
  <g id="bp-dividers" stroke="#38BDF8" stroke-opacity="0.38" stroke-width="2" opacity="0">
    <path d="M${FX} ${NAV_Y} H${FR}"/>
    <path d="M${FX} ${HERO_B} H${FR}"/>
    <path d="M${SPLIT_X} ${NAV_Y} V${HERO_B}"/>
  </g>
  <g id="bp-nav" opacity="0">
    <polygon points="${hexPts(104, 117, 17)}" fill="#0A1428" stroke="#38BDF8" stroke-width="3" stroke-linejoin="round"/>
    <rect x="98" y="111" width="12" height="12" rx="2" fill="#7DD3FC"/>
    <rect x="132" y="111" width="70" height="12" rx="6" fill="#E2E8F0"/>
    <g fill="#BAE6FD" fill-opacity="0.8">
      <rect x="262" y="113" width="44" height="8" rx="4"/>
      <rect x="322" y="113" width="50" height="8" rx="4"/>
      <rect x="388" y="113" width="40" height="8" rx="4"/>
    </g>
    <path d="${chamferRect(452, 103, 66, 28, 8)}" fill="url(#bpSky)"/>
    <rect x="466" y="114" width="38" height="6" rx="3" fill="#070B14" fill-opacity="0.8"/>
  </g>
  <g id="bp-hero" opacity="0">
    <polygon points="${hexPts(94, 190, 8)}" fill="#0A1428" stroke="#38BDF8" stroke-width="2.4"/>
    <rect x="112" y="186" width="92" height="9" rx="4.5" fill="#38BDF8"/>
    <rect x="84" y="214" width="222" height="20" rx="6" fill="#F8FAFC"/>
    <rect x="84" y="244" width="190" height="20" rx="6" fill="url(#bpSky)"/>
    <rect x="84" y="278" width="206" height="9" rx="4.5" fill="#94A3B8" fill-opacity="0.7"/>
    <rect x="84" y="294" width="160" height="9" rx="4.5" fill="#94A3B8" fill-opacity="0.5"/>
  </g>
  <g id="bp-cta" opacity="0">
    <path d="${chamferRect(84, 320, 124, 36, 10)}" fill="url(#bpOrange)"/>
    <path d="M94 320 H198 L208 330 H84 Z" fill="#FDE047" fill-opacity="0.22"/>
    <rect x="100" y="334" width="70" height="8" rx="4" fill="#070B14" fill-opacity="0.82"/>
    <path d="M184 332 L190 338 L184 344" stroke="#070B14" stroke-opacity="0.82" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${chamferRect(220, 320, 92, 36, 10)}" fill="#0F1C34" stroke="#38BDF8" stroke-opacity="0.6" stroke-width="2"/>
    <rect x="236" y="334" width="60" height="8" rx="4" fill="#BAE6FD" fill-opacity="0.85"/>
  </g>
  <g id="bp-visual" opacity="0">
    <path d="${chamferRect(348, 170, 170, 182, 16)}" fill="#0C172B" stroke="#38BDF8" stroke-opacity="0.5" stroke-width="2.2"/>
    <path d="${chamferRect(392, 190, 108, 74, 10)}" fill="#132444" stroke="#38BDF8" stroke-opacity="0.45" stroke-width="2"/>
    <rect x="406" y="204" width="52" height="7" rx="3.5" fill="#7DD3FC" fill-opacity="0.55"/>
    <rect x="406" y="218" width="76" height="6" rx="3" fill="#38BDF8" fill-opacity="0.28"/>
    <path d="${chamferRect(366, 214, 104, 70, 10)}" fill="#0F1D36" stroke="#7DD3FC" stroke-opacity="0.55" stroke-width="2"/>
    <rect x="378" y="228" width="44" height="7" rx="3.5" fill="#E2E8F0" fill-opacity="0.85"/>
    <rect x="378" y="242" width="70" height="6" rx="3" fill="#38BDF8" fill-opacity="0.35"/>
    <rect x="378" y="254" width="56" height="6" rx="3" fill="#38BDF8" fill-opacity="0.25"/>
    <path d="${chamferRect(372, 262, 124, 72, 10)}" fill="#0A1528" stroke="#38BDF8" stroke-opacity="0.7" stroke-width="2.2"/>
    <path d="M384 322 H484" stroke="#38BDF8" stroke-opacity="0.45" stroke-width="1.6"/>
    <g>
      <rect x="390" y="304" width="12" height="18" rx="2" fill="#1E4E7A"/>
      <rect x="408" y="294" width="12" height="28" rx="2" fill="#2272A8"/>
      <rect x="426" y="300" width="12" height="22" rx="2" fill="#2B8CC4"/>
      <rect x="444" y="284" width="12" height="38" rx="2" fill="#38BDF8"/>
      <rect x="462" y="276" width="12" height="46" rx="2" fill="url(#bpOrange)"/>
    </g>
    <path d="M396 300 L414 290 L432 296 L450 280 L468 272" stroke="#BAE6FD" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="0.9"/>
    <g fill="#070B14" stroke="#BAE6FD" stroke-width="2">
      <circle cx="396" cy="300" r="3.2"/><circle cx="414" cy="290" r="3.2"/><circle cx="432" cy="296" r="3.2"/><circle cx="450" cy="280" r="3.2"/>
    </g>
    <circle cx="468" cy="272" r="3.6" fill="#070B14" stroke="#FBBF24" stroke-width="2"/>
  </g>
  ${cards}
  <g id="bp-seat" stroke="#BAE6FD" stroke-width="2.2" stroke-linecap="round" opacity="0"></g>
</svg>`;
}