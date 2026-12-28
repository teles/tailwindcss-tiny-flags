import { compile } from 'tailwindcss';
import plugin from '../src/index.js';

/** Runs the real Tailwind, with the real plugin, in the browser. For one flag, it is also the CSS for a page without Tailwind. */
export async function toCss(...codes: string[]): Promise<string> {
  const { build } = await compile('@tailwind utilities; @plugin "tailwindcss-tiny-flags";', { loadModule: async () => ({ path: '', base: '', module: plugin }) });
  return build(codes.map((code) => `flag-${code}`)).replace(/^\/\*.*?\*\/\s*/s, '').trim();
}
