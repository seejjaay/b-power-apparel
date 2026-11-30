// Generates the placeholder garment SVGs in public/placeholders/.
// Swap these for real product shots later: keep the same file names, or update src/data/catalog.js.
// Every garment shares one 400x460 canvas, so a "plain" and a "print" file line up pixel for pixel
// (the hero reveal depends on that). Real photos need the same: same size, same framing.
import { mkdirSync, writeFileSync } from 'node:fs';

const OUT = new URL('../public/placeholders/', import.meta.url);
mkdirSync(OUT, { recursive: true });

const W = 400;
const H = 460;

const SHAPES = {
  tee: 'M152 46 Q200 92 248 46 L314 66 L390 146 L346 188 L318 160 L322 440 Q200 452 78 440 L82 160 L54 188 L10 146 L86 66 Z',
  jersey: 'M138 34 Q200 128 262 34 L298 40 Q300 128 340 158 L336 440 Q200 452 64 440 L60 158 Q100 128 102 40 Z',
  polo: 'M152 46 Q200 72 248 46 L314 66 L390 146 L346 188 L318 160 L322 440 Q200 452 78 440 L82 160 L54 188 L10 146 L86 66 Z',
  shirt: 'M152 46 Q200 72 248 46 L314 66 L390 146 L346 188 L318 160 L322 440 Q200 456 78 440 L82 160 L54 188 L10 146 L86 66 Z',
  hoodie:
    'M146 64 Q200 100 254 64 L318 78 Q352 94 364 150 L394 400 L350 412 L322 214 L324 440 Q200 452 76 440 L78 214 L50 412 L6 400 L36 150 Q48 94 82 78 Z',
  jacket:
    'M148 52 Q200 70 252 52 L318 72 Q352 90 364 150 L394 400 L350 412 L322 214 L324 440 Q200 452 76 440 L78 214 L50 412 L6 400 L36 150 Q48 90 82 72 Z',
};

const stitch = (d, color, w = 2) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-dasharray="5 4" stroke-linecap="round"/>`;

// Construction details drawn over the body: collars, plackets, cuffs, seams.
function details(shape, t) {
  const hem = stitch('M84 428 Q200 440 316 428', t.line);
  switch (shape) {
    case 'tee':
      return `
        <path d="M152 46 Q200 58 248 46 Q200 92 152 46 Z" fill="${t.inner}"/>
        <path d="M152 46 Q200 92 248 46" fill="none" stroke="${t.trim}" stroke-width="9" stroke-linecap="round"/>
        ${stitch('M18 137 L62 179', t.line)}${stitch('M382 137 L338 179', t.line)}${hem}`;
    case 'jersey':
      return `
        <path d="M138 34 Q200 52 262 34 Q200 128 138 34 Z" fill="${t.inner}"/>
        <path d="M138 34 Q200 128 262 34" fill="none" stroke="${t.trim}" stroke-width="12" stroke-linecap="round"/>
        <path d="M298 40 Q300 128 340 158" fill="none" stroke="${t.trim}" stroke-width="10" stroke-linecap="round"/>
        <path d="M102 40 Q100 128 60 158" fill="none" stroke="${t.trim}" stroke-width="10" stroke-linecap="round"/>${hem}`;
    case 'polo':
      return `
        <path d="M152 46 Q200 58 248 46 Q200 72 152 46 Z" fill="${t.inner}"/>
        <rect x="188" y="70" width="24" height="100" rx="2" fill="${t.placket}" stroke="${t.line}" stroke-width="1.5"/>
        <circle cx="200" cy="104" r="4.5" fill="${t.button}"/><circle cx="200" cy="140" r="4.5" fill="${t.button}"/>
        <path d="M200 74 L150 44 L132 60 L176 116 Z" fill="${t.trim}" stroke="${t.trimStroke}" stroke-width="2.5" stroke-linejoin="round"/>
        <path d="M200 74 L250 44 L268 60 L224 116 Z" fill="${t.trim}" stroke="${t.trimStroke}" stroke-width="2.5" stroke-linejoin="round"/>
        <path d="M14 142 L58 184" stroke="${t.trim}" stroke-width="12"/><path d="M386 142 L342 184" stroke="${t.trim}" stroke-width="12"/>${hem}`;
    case 'shirt':
      return `
        <path d="M150 44 Q200 30 250 44 L250 56 Q200 44 150 56 Z" fill="${t.trim}"/>
        ${stitch('M200 78 L200 450', t.line)}
        ${[106, 156, 206, 256, 306, 356, 406].map((y) => `<circle cx="200" cy="${y}" r="4.5" fill="${t.button}"/>`).join('')}
        <rect x="236" y="166" width="54" height="60" rx="3" fill="none" stroke="${t.line}" stroke-width="2"/>
        <path d="M200 78 L150 46 L134 60 L166 110 Z" fill="${t.trim}" stroke="${t.trimStroke}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M200 78 L250 46 L266 60 L234 110 Z" fill="${t.trim}" stroke="${t.trimStroke}" stroke-width="2" stroke-linejoin="round"/>
        ${stitch('M18 137 L62 179', t.line)}${stitch('M382 137 L338 179', t.line)}`;
    case 'hoodie':
      return `
        <path d="M124 86 Q126 16 200 12 Q274 16 276 86 Q252 114 200 116 Q148 114 124 86 Z" fill="${t.hood}" stroke="${t.line}" stroke-width="1.5"/>
        <path d="M148 82 Q158 40 200 38 Q242 40 252 82 Q230 102 200 104 Q170 102 148 82 Z" fill="${t.inner}"/>
        <path d="M184 106 L180 192 M216 106 L220 192" stroke="${t.cord}" stroke-width="4" stroke-linecap="round"/>
        <path d="M132 304 L268 304 L292 398 L108 398 Z" fill="none" stroke="${t.line}" stroke-width="2.5" stroke-linejoin="round"/>
        <path d="M6 400 L50 412 L53 394 L9 382 Z M394 400 L350 412 L347 394 L391 382 Z" fill="${t.trim}"/>
        <path d="M76 440 Q200 452 324 440 L324 418 Q200 430 76 418 Z" fill="${t.trim}"/>`;
    case 'jacket':
      return `
        <path d="M148 52 Q200 40 252 52 Q200 70 148 52 Z" fill="${t.inner}"/>
        <path d="M148 52 Q200 70 252 52 L256 86 Q200 104 144 86 Z" fill="${t.trim}" stroke="${t.trimStroke}" stroke-width="2"/>
        <path d="M200 96 L200 448" stroke="${t.zip}" stroke-width="5" stroke-dasharray="3 2"/>
        <rect x="195" y="104" width="10" height="22" rx="3" fill="${t.zip}"/>
        ${stitch('M150 64 L92 206', t.line)}${stitch('M250 64 L308 206', t.line)}
        <path d="M6 400 L50 412 L53 394 L9 382 Z M394 400 L350 412 L347 394 L391 382 Z" fill="${t.trim}"/>
        <path d="M76 440 Q200 452 324 440 L324 418 Q200 430 76 418 Z" fill="${t.trim}"/>`;
    default:
      return '';
  }
}

// Print patterns, clipped to the garment body.
const wordmark = (y, size, fill, stroke) =>
  `<text x="200" y="${y}" text-anchor="middle" font-family="Arial Black, Impact, Helvetica, sans-serif" font-weight="900" font-style="italic" font-size="${size}" letter-spacing="1" fill="${fill}" stroke="${stroke}" stroke-width="4" paint-order="stroke" stroke-linejoin="round">B-POWER</text>`;

const PATTERNS = {
  plain: (c) => `<rect width="${W}" height="${H}" fill="${c.base}"/>`,

  sweep: (c) => {
    const lines = Array.from(
      { length: 7 },
      (_, i) =>
        `<path d="M-20 ${296 - i * 9} C120 ${266 - i * 9} 260 ${146 - i * 9} 420 ${6 - i * 9}" stroke="${c.b}" stroke-width="2" fill="none" opacity=".5"/>`,
    ).join('');
    return `
      <rect width="${W}" height="${H}" fill="${c.base}"/>
      <path d="M-20 330 C120 300 260 180 420 40 L420 150 C280 250 140 360 -20 440 Z" fill="${c.a}"/>
      <path d="M-20 480 C140 430 300 340 420 270 L420 480 Z" fill="${c.a}" opacity=".88"/>
      ${lines}
      <path d="M-20 362 C130 322 270 212 420 102" stroke="${c.b}" stroke-width="6" fill="none"/>
      ${wordmark(c.number ? 196 : 222, 38, c.text, c.a)}
      ${c.number ? `<text x="200" y="292" text-anchor="middle" font-family="Arial Black, Impact, Helvetica, sans-serif" font-weight="900" font-size="84" fill="${c.text}" stroke="${c.a}" stroke-width="5" paint-order="stroke">${c.number}</text>` : ''}`;
  },

  bolt: (c) => {
    const slashes = Array.from(
      { length: 6 },
      (_, i) => `<path d="M${262 + i * 18} 36 L${204 + i * 18} 148" stroke="${c.a}" stroke-width="3" opacity=".45"/>`,
    ).join('');
    return `
      <rect width="${W}" height="${H}" fill="${c.base}"/>
      <path d="M30 470 L150 250 L118 252 L232 40 L196 220 L236 216 L110 470 Z" fill="${c.a}"/>
      <path d="M250 470 L340 300 L314 302 L410 150 L410 470 Z" fill="${c.a}" opacity=".92"/>
      ${slashes}
      <path d="M56 128 L140 62" stroke="${c.a}" stroke-width="6"/>
      ${wordmark(206, 40, c.text, c.base)}`;
  },

  waves: (c) => {
    const lines = Array.from(
      { length: 18 },
      (_, i) =>
        `<path d="M-20 ${470 - i * 6} C90 ${440 - i * 9} 170 ${300 - i * 10} ${250 + i * 4} ${40 + i * 2}" stroke="${c.a}" stroke-width="1.6" fill="none" opacity="${(0.95 - i * 0.035).toFixed(2)}"/>`,
    ).join('');
    return `
      <rect width="${W}" height="${H}" fill="${c.base}"/>
      <path d="M210 0 L420 0 L420 236 C330 206 262 124 236 30 Z" fill="${c.a}"/>
      ${lines}
      <circle cx="278" cy="156" r="20" fill="${c.base}" stroke="${c.text}" stroke-width="2"/>
      <text x="278" y="164" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="22" fill="${c.text}">B</text>`;
  },

  honey: (c) => `
      <defs>
        <pattern id="hx" width="34" height="58.8" patternUnits="userSpaceOnUse">
          <path d="M17 0 L34 9.8 L34 29.4 L17 39.2 L0 29.4 L0 9.8 Z M17 39.2 L17 58.8" fill="none" stroke="${c.a}" stroke-width="1.5" opacity=".4"/>
        </pattern>
        <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="${c.a}" stop-opacity="0"/>
          <stop offset="1" stop-color="${c.a}" stop-opacity=".9"/>
        </linearGradient>
      </defs>
      <rect width="${W}" height="${H}" fill="${c.base}"/>
      <rect width="${W}" height="${H}" fill="url(#hx)"/>
      <rect y="250" width="${W}" height="210" fill="url(#fade)"/>
      ${wordmark(226, 34, c.text, c.base)}`,

  uniform: (c) => `
      <rect width="${W}" height="${H}" fill="${c.base}"/>
      <path d="M56 150 L100 160 L104 470 L56 470 Z M344 150 L300 160 L296 470 L344 470 Z" fill="${c.a}"/>
      <path d="M100 160 L104 470 M300 160 L296 470" stroke="${c.b}" stroke-width="3"/>
      <circle cx="263" cy="196" r="15" fill="${c.a}" stroke="${c.b}" stroke-width="2"/>
      <text x="263" y="202" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="16" fill="${c.b}">B</text>`,
};

// Soft volume: dark at the side seams, a little light down the middle, heavier at the hem.
const SHADING = `
  <defs>
    <linearGradient id="sh" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#000" stop-opacity=".3"/>
      <stop offset=".2" stop-color="#000" stop-opacity=".05"/>
      <stop offset=".5" stop-color="#fff" stop-opacity=".07"/>
      <stop offset=".8" stop-color="#000" stop-opacity=".07"/>
      <stop offset="1" stop-color="#000" stop-opacity=".34"/>
    </linearGradient>
    <linearGradient id="sv" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity=".1"/>
      <stop offset=".6" stop-color="#000" stop-opacity="0"/>
      <stop offset="1" stop-color="#000" stop-opacity=".2"/>
    </linearGradient>
  </defs>`;
const FOLDS = `
  <rect width="${W}" height="${H}" fill="url(#sh)"/>
  <rect width="${W}" height="${H}" fill="url(#sv)"/>
  <path d="M128 250 Q150 330 138 440" stroke="#000" stroke-opacity=".035" stroke-width="34" fill="none" stroke-linecap="round"/>
  <path d="M276 260 Q256 340 268 440" stroke="#000" stroke-opacity=".03" stroke-width="28" fill="none" stroke-linecap="round"/>`;

function garment(shape, pattern, colors, trims) {
  const d = SHAPES[shape];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
  ${SHADING}
  <clipPath id="body"><path d="${d}"/></clipPath>
  <g clip-path="url(#body)">${PATTERNS[pattern](colors)}${FOLDS}</g>
  ${details(shape, trims)}
  <path d="${d}" fill="none" stroke="#000" stroke-opacity=".28" stroke-width="1.5" stroke-linejoin="round"/>
</svg>
`;
}

// The blank every hero garment starts as: an undyed white piece.
const BLANK = { base: '#EEEAE2' };
const BLANK_TRIM = {
  trim: '#E2DDD3',
  trimStroke: '#CFC8BA',
  inner: '#C9C2B4',
  line: '#BDB5A6',
  button: '#F8F6F1',
  placket: '#E6E1D8',
  hood: '#EEEAE2',
  cord: '#F8F6F1',
  zip: '#BDB5A6',
};

const ONYX = '#0E0C08';
const GOLD = '#F2B705';
const GOLD_DEEP = '#E1A40A';
const IVORY = '#F4F1EA';

const darkTrim = (accent) => ({
  trim: '#16130D',
  trimStroke: accent,
  inner: '#050403',
  line: '#3A3326',
  button: accent,
  placket: '#16130D',
  hood: '#16130D',
  cord: accent,
  zip: accent,
});

const files = {};
const add = (name, shape, pattern, colors, trims) => (files[name] = garment(shape, pattern, colors, trims));

// ---- Hero: each garment as a blank and with its full print ----
const HERO = [
  ['tee', 'tee', 'bolt', { base: ONYX, a: GOLD, b: '#F6D46A', text: '#FFFFFF' }, { ...darkTrim(GOLD), trim: GOLD }],
  [
    'jersey',
    'jersey',
    'sweep',
    { base: GOLD, a: ONYX, b: '#FFFFFF', text: '#FFFFFF', number: '00' },
    { ...darkTrim(GOLD), trim: ONYX, inner: '#A87C00', line: '#9A7300' },
  ],
  ['polo', 'polo', 'waves', { base: ONYX, a: GOLD_DEEP, text: '#F6D46A' }, darkTrim(GOLD_DEEP)],
  ['hoodie', 'hoodie', 'honey', { base: '#15120B', a: GOLD_DEEP, text: '#F2D27A' }, darkTrim(GOLD_DEEP)],
  [
    'uniform',
    'shirt',
    'uniform',
    { base: IVORY, a: '#15120B', b: '#D9A21B' },
    { ...BLANK_TRIM, trim: '#15120B', trimStroke: '#D9A21B', button: '#D9A21B', line: '#C9C2B4' },
  ],
];
for (const [id, shape, pattern, colors, trims] of HERO) {
  add(`hero-${id}-plain.svg`, shape, 'plain', BLANK, BLANK_TRIM);
  add(`hero-${id}-print.svg`, shape, pattern, colors, trims);
}

// ---- The rack ----
const RACK = [
  ['courtside', 'jersey', 'sweep', { base: GOLD, a: ONYX, b: '#FFFFFF', text: '#FFFFFF', number: '23' }, { ...darkTrim(GOLD), trim: ONYX, inner: '#A87C00', line: '#9A7300' }],
  ['spiker', 'tee', 'sweep', { base: '#14213F', a: GOLD, b: '#FFFFFF', text: '#FFFFFF', number: '7' }, { ...darkTrim(GOLD), trim: GOLD, inner: '#0A1122' }],
  ['thunder', 'tee', 'bolt', { base: ONYX, a: GOLD, b: '#F6D46A', text: '#FFFFFF' }, { ...darkTrim(GOLD), trim: GOLD }],
  ['boardroom', 'polo', 'waves', { base: ONYX, a: GOLD_DEEP, text: '#F6D46A' }, darkTrim(GOLD_DEEP)],
  ['honeycomb', 'hoodie', 'honey', { base: '#15120B', a: GOLD_DEEP, text: '#F2D27A' }, darkTrim(GOLD_DEEP)],
  ['varsity', 'jacket', 'uniform', { base: '#5E1620', a: IVORY, b: '#D9A21B' }, { ...darkTrim('#D9A21B'), trim: IVORY, trimStroke: '#D9A21B', inner: '#2E0A10' }],
  ['campus', 'shirt', 'uniform', { base: IVORY, a: '#1B2A4A', b: '#D9A21B' }, { ...BLANK_TRIM, trim: '#1B2A4A', trimStroke: '#D9A21B', button: '#1B2A4A' }],
  ['executive', 'shirt', 'uniform', { base: '#15120B', a: '#2A2418', b: '#D9A21B' }, { ...darkTrim('#D9A21B'), trim: '#2A2418' }],
  ['esports', 'tee', 'bolt', { base: '#2B2F36', a: '#C9C6BF', b: '#FFFFFF', text: '#FFFFFF' }, { ...darkTrim('#C9C6BF'), trim: '#C9C6BF', inner: '#14161A', line: '#4A505A' }],
  ['funrun', 'tee', 'sweep', { base: IVORY, a: GOLD_DEEP, b: ONYX, text: ONYX }, { ...BLANK_TRIM, trim: GOLD_DEEP }],
  ['training', 'hoodie', 'honey', { base: '#1F3B2D', a: GOLD_DEEP, text: '#F2D27A' }, { ...darkTrim(GOLD_DEEP), trim: '#183024', hood: '#1F3B2D', inner: '#0B1610', line: '#2F5040' }],
  ['windbreaker', 'jacket', 'sweep', { base: ONYX, a: GOLD_DEEP, b: '#F6D46A', text: '#FFFFFF' }, darkTrim(GOLD_DEEP)],
];
for (const [id, shape, pattern, colors, trims] of RACK) add(`rack-${id}.svg`, shape, pattern, colors, trims);

for (const [name, svg] of Object.entries(files)) writeFileSync(new URL(name, OUT), svg.replace(/\n\s*\n/g, '\n'));
console.log(`wrote ${Object.keys(files).length} placeholders`);
