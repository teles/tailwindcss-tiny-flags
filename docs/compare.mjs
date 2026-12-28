/**
 * Compares every flag with the SVGs of flag-icons (4:3) and country-flag-icons (3:2), which are only development dependencies.
 *   pnpm compare            writes docs/comparison.json
 *   pnpm compare --sheets   also writes sheets to look at, in the folder given by SHEETS
 *
 * The question it answers: at 24 x 16 pixels, is each flag closer to its own SVG than to that of any other country?
 */
import { compile } from '@tailwindcss/node';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { codes } from '../dist/codes.js';

const css = (await compile('@import "tailwindcss"; @plugin "../dist/index.js";', { base: import.meta.dirname, onDependency() {} })).build(codes.map((c) => `flag-${c}`));
const SETS = { 'flag-icons': (code) => `flag-icons/flags/4x3/${code}.svg`, 'country-flag-icons': (code) => `country-flag-icons/3x2/${code.toUpperCase()}.svg` };
/** Stretched to the same 3:2 as ours. Otherwise the 4:3 ones would have white bars at the sides. */
const svg = (code, set = 'flag-icons') => `data:image/svg+xml;base64,${Buffer.from(readFileSync(new URL(`../node_modules/${SETS[set](code)}`, import.meta.url), 'utf8').replace('<svg ', '<svg preserveAspectRatio="none" ')).toString('base64')}`;
const page = (body, style = '') => `<!doctype html><meta charset="utf-8"><style>${css}</style><style>body{margin:0;background:#fff;font:11px system-ui}img{display:block}${style}</style>${body}`;

const browser = await chromium.launch({ channel: 'chrome' });
const [W, H, COLUMNS, SCALE] = [24, 16, 20, 2];
const tab = await browser.newPage({ viewport: { width: W * COLUMNS, height: H * Math.ceil(codes.length / COLUMNS) }, deviceScaleFactor: SCALE });
const grid = (cell) => page(`<div class="g">${codes.map(cell).join('')}</div>`, `.g{display:grid;grid-template-columns:repeat(${COLUMNS},${W}px)}.g>*{width:${W}px;height:${H}px}`);

/** The colors of all the flags, one list of numbers for each. */
async function pixels(html) {
  await tab.setContent(html);
  const png = (await tab.screenshot()).toString('base64');
  return tab.evaluate(async ([png, n, w, h, columns]) => {
    const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
    const context = new OffscreenCanvas(image.width, image.height).getContext('2d', { willReadFrequently: true });
    context.drawImage(image, 0, 0);
    return Array.from({ length: n }, (_, i) => [...context.getImageData((i % columns) * w, Math.floor(i / columns) * h, w, h).data].filter((_, k) => k % 4 !== 3));
  }, [png, codes.length, W * SCALE, H * SCALE, COLUMNS]);
}
const ours = await pixels(grid((c) => `<i class="flag-${c}"></i>`));
/** Average difference between two flags: 0 is the same, 100 is black against white. */
const difference = (a, b) => a.reduce((sum, value, i) => sum + Math.abs(value - b[i]), 0) / a.length / 2.55;

const cells = (set) => grid((c) => `<img src="${svg(c, set)}">`);
const theirs = {};
for (const set of Object.keys(SETS)) theirs[set] = await pixels(cells(set));

/** For how many countries is a drawing closer to the reference of the same country than to that of any other? */
function identify(drawings, references) {
  const own = codes.map((_, i) => difference(drawings[i], references[i]));
  // Territories that fly the flag of another country, and pairs that really are the same, do not count as a mistake.
  const mistaken = codes.filter((_, i) => codes.some((_, j) => j !== i && difference(references[i], references[j]) > 1.5 && difference(drawings[i], references[j]) <= own[i]));
  const sorted = [...own].sort((a, b) => a - b);
  return { closestToItsOwn: codes.length - mistaken.length, medianDifference: Math.round(sorted[sorted.length >> 1] * 10) / 10, mistaken: mistaken.join(' ') };
}
const [a, b] = Object.keys(SETS);
const report = {
  size: `${W}x${H} at ${SCALE}x`, flags: codes.length,
  [`tiny-flags against ${a}`]: identify(ours, theirs[a]),
  [`tiny-flags against ${b}`]: identify(ours, theirs[b]),
  // The yardstick: how well two sets of real SVGs agree with each other.
  [`${b} against ${a}`]: identify(theirs[b], theirs[a]),
  [`${a} against ${b}`]: identify(theirs[a], theirs[b]),
};
console.log(report);
writeFileSync(new URL('comparison.json', import.meta.url), `${JSON.stringify(report, null, 2)}\n`);

if (process.argv.includes('--sheets')) {
  const folder = process.env.SHEETS;
  mkdirSync(folder, { recursive: true });
  const wide = await browser.newPage({ viewport: { width: 1300, height: 800 }, deviceScaleFactor: 1 });
  for (let i = 0; i * 42 < codes.length; i++) {
    const cells = codes.slice(i * 42, i * 42 + 42).map((c) => `<figure><b>${c}</b><i class="flag-${c}"></i><img src="${svg(c)}"><img class="b" src="${svg(c, 'country-flag-icons')}"><span class="flag-${c}"></span></figure>`).join('');
    await wide.setContent(page(cells, 'body{display:grid;grid-template-columns:repeat(6,1fr);gap:8px;padding:8px;background:#ddd}figure{margin:0;display:flex;gap:3px;align-items:end}b{width:14px}i{height:50px!important}img{width:60px;height:45px}img.b{width:60px;height:40px}span{height:16px!important}'));
    await wide.screenshot({ path: `${folder}/${i}.png`, fullPage: true });
  }
}
await browser.close();
