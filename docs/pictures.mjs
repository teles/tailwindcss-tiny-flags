/** Makes the images of the README, from the plugin itself: `pnpm pictures`. */
import { compile } from '@tailwindcss/node';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { codes } from '../dist/codes.js';

const css = (await compile('@import "tailwindcss"; @plugin "../dist/index.js";', { base: import.meta.dirname, onDependency() {} })).build(codes.map((c) => `flag-${c}`));
const svg = (code) => `data:image/svg+xml;base64,${readFileSync(new URL(`../node_modules/flag-icons/flags/4x3/${code}.svg`, import.meta.url)).toString('base64')}`;
const browser = await chromium.launch({ channel: 'chrome' });
async function picture(name, width, body, style, colorScheme = 'light') {
  const page = await browser.newPage({ viewport: { width, height: 100 }, deviceScaleFactor: 2, colorScheme });
  await page.setContent(`<!doctype html><meta charset="utf-8"><style>${css}</style><style>:root{color-scheme:light dark}body{margin:0;font:13px system-ui;background:light-dark(#fff,#0d1117);color:light-dark(#1b1a18,#f3f0e9)}${style}</style>${body}`);
  await page.locator('main').screenshot({ path: new URL(`images/${name}.png`, import.meta.url).pathname });
  await page.close();
}

for (const scheme of ['light', 'dark'])
  await picture(`flags-${scheme}`, 1000, `<main>${codes.map((c) => `<i class="flag-${c}"></i>`).join('')}</main>`,
    'main{padding:12px;display:grid;grid-template-columns:repeat(25,1fr);gap:10px 0;justify-items:center}i{height:20px!important;box-shadow:0 0 0 1px light-dark(#0002,#fff3);border-radius:2px}.flag-np{box-shadow:none}', scheme);

const HARD = ['mx', 'br', 'pt', 'es', 'us', 'kr', 'bt', 'lk', 'sa', 'me', 'ke', 'kg'];
await picture('side-by-side', 916, `<main><table><tr><th></th>${HARD.map((c) => `<th>${c}</th>`).join('')}</tr>
  ${[['16px', 16], ['24px', 24], ['40px', 40]].map(([label, size]) => `<tr><th>CSS, ${label}</th>${HARD.map((c) => `<td><i class="flag-${c}" style="height:${size}px"></i></td>`).join('')}</tr><tr class="svg"><th>SVG, ${label}</th>${HARD.map((c) => `<td><img src="${svg(c)}" style="height:${size}px;width:auto"></td>`).join('')}</tr>`).join('')}</table></main>`,
  'main{padding:12px;background:#fff;color:#1b1a18}table{border-spacing:0}th{font-weight:400;color:#66625b;text-align:left;white-space:nowrap;padding-right:10px}td{padding:4px 4px;text-align:center}td>*{display:inline-block;vertical-align:middle;box-shadow:0 0 0 1px #0002}.svg td,.svg th{padding-bottom:12px}');
await browser.close();
