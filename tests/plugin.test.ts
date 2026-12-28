import { compile } from 'tailwindcss';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import { codes } from '../src/codes.js';
import { cut, crescent, h, hole, oval, rect, type Shape } from '../src/draw.js';
import { FLAGS } from '../src/flags.js';
import plugin from '../src/index.js';

const require = createRequire(import.meta.url);
const tailwind = readFileSync(require.resolve('tailwindcss/index.css'), 'utf8');
const iso: string[] = JSON.parse(readFileSync(require.resolve('flag-icons/country.json'), 'utf8')).filter((c: { iso: boolean }) => c.iso).map((c: { code: string }) => c.code);

/** Compiles classes with the real Tailwind. */
async function css(classes: string, options = '') {
  const { build } = await compile(`@import "tailwindcss" ${options}; @plugin "flags";`, {
    loadStylesheet: async () => ({ path: '', base: '', content: tailwind }),
    loadModule: async () => ({ path: '', base: '', module: plugin }),
  });
  return build(classes.split(' '));
}
const utilities = async (classes: string) => (await css(classes)).split('@layer utilities {')[1] ?? '';

describe('countries', () => {
  it('has the 249 codes of ISO 3166-1, except il', () => {
    expect(iso).toHaveLength(249);
    expect(codes).toEqual(iso.filter((c) => c !== 'il').sort());
  });
  it('includes Palestine', async () => expect(await utilities('flag-ps')).toContain('clip-path: polygon('));
  it('generates every flag', async () => {
    const out = await utilities(codes.map((c) => `flag-${c}`).join(' '));
    for (const code of codes) expect(out).toContain(`.flag-${code} {`);
  });
  it.each(['flag-il', 'flag-zz', 'flag-BR', 'flag-constructor', 'flag-[br_x]', 'flag'])('generates nothing for %s', async (name) => expect(await utilities(name)).not.toContain('background'));
});

describe('drawings', () => {
  const all = Object.entries(FLAGS);
  it('use only CSS: no images, no emoji, no text', () => {
    for (const [code, styles] of all) {
      const text = JSON.stringify(styles);
      expect(text, code).not.toMatch(/url\(|image-set|data:|font|[^\x20-\x7e]/);
      expect([...text.matchAll(/"content":"(.*?[^\\])"/g)].every((m) => m[1] === '\\"\\"'), code).toBe(true);
    }
  });
  it('have no broken number or color', () => {
    for (const [code, styles] of all) {
      expect(JSON.stringify(styles), code).not.toMatch(/NaN|undefined|Infinity|null/);
      for (const [color] of JSON.stringify(styles).matchAll(/#\w+/g)) expect(color, code).toMatch(/^#([\da-f]{3,4}|[\da-f]{6})$/);
    }
  });
  it('are different from each other, except where the flag is the same', () => {
    const groups = Map.groupBy(all, ([, styles]) => JSON.stringify(styles)).values();
    expect([...groups].filter((g) => g.length > 1).map((g) => g.map(([code]) => code).join(' '))).toEqual(['au hm', 'bl fr gf gp mf pm re wf yt', 'bq nl', 'bv no sj', 'gb sh', 'um us']);
  });
});

describe('the class', () => {
  it('follows the text size and lets any other class win', async () => {
    const out = await utilities('flag-br h-6');
    expect(out).toMatch(/:where\(&\) \{[^}]*height: 1em;[^}]*aspect-ratio: 3 \/ 2;/);
    expect(out.replace(/:where\(&\) \{[^}]*\}/, '').split('.h-6')[0]).not.toMatch(/height:|display:|vertical-align:/);
  });
  it('works with variants and with a prefix', async () => {
    expect(await css('md:flag-br hover:flag-pt')).toMatch(/\(width >= 48rem\)[\s\S]*:hover|:hover[\s\S]*\(width >= 48rem\)/);
    expect(await css('tw:flag-br', 'prefix(tw)')).toContain('.tw\\:flag-br');
  });
  it('keeps the colors in high contrast and on paper', async () => {
    const out = await utilities('flag-br');
    expect(out).toContain('forced-color-adjust: none');
    expect(out).toContain('print-color-adjust: exact');
  });
  it('only adds the flags in use', async () => expect((await utilities('flag-it')).length).toBeLessThan(900));
});

describe('the pencil', () => {
  const area = (shape: Shape) => shape.reduce((sum, [x, y], i) => { const [nx, ny] = shape[(i + 1) % shape.length]!; return sum + x * ny - nx * y; }, 0) / 2;
  it('divides the bands by their weight', () => expect(h('red', 'white 2', 'red')).toBe('linear-gradient(red 25%, white 0 75%, red 0)'));
  it('turns every shape the same way, and holes the other way', () => {
    const { shapes } = cut('red', rect(0, 0, 2, 2), [...rect(0, 0, 2, 2)].reverse(), hole(rect(0.5, 0.5, 1, 1)));
    expect(shapes.map(area)).toEqual([4, 4, -1]);
  });
  it('bites a disc to make a crescent', () => {
    const moon = area(crescent(15, 10, 5, 4, 1.5));
    expect(moon).toBeGreaterThan(area(oval(15, 10, 5)) - area(oval(15, 10, 4)));
    expect(moon).toBeLessThan(area(oval(15, 10, 5)) * 0.5);
  });
});
