import '@fontsource-variable/instrument-sans/index.css';
import '@fontsource/red-hat-mono/400.css';
import './style.css';
import { codes } from '../src/codes.js';
import { toCss } from './compile.js';
import { LANGUAGES, nameOf, search, type Language } from './countries.js';

const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...children: (Node | string)[]): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  Object.assign(node, props);
  node.append(...children);
  return node;
}
const icon = (code: string) => { const i = el('i', { className: `flag-${code}` }); i.ariaHidden = 'true'; return i; };

document.head.append(el('style', { textContent: await toCss(...codes) }));

const params = new URLSearchParams(location.search);
const input = $<HTMLInputElement>('#search');
const list = $('#flags');
const language = $<HTMLSelectElement>('#language');
for (const [code, name] of Object.entries(LANGUAGES)) language.append(el('option', { value: code, textContent: name }));
input.value = params.get('q') ?? '';
/** The class that sets each height. Without one, the flag is as tall as the text. */
const SIZES = [{ add: '', label: 'text', px: 15 }, { add: ' h-4', label: 'h-4', px: 16 }, { add: ' h-6', label: 'h-6', px: 24 }, { add: ' h-8', label: 'h-8', px: 32 }];
let size = SIZES[0]!;
let chosen = codes.find((c) => c === params.get('flag')?.toLowerCase()) ?? 'br';
const names = () => language.value as Language;

/** Keeps the address up to date, so that it can be shared. It waits for a pause: browsers limit how often it can change. */
let saving = 0;
function save() {
  clearTimeout(saving);
  saving = window.setTimeout(() => {
    const query = new URLSearchParams({ ...(input.value.trim() && { q: input.value.trim() }), ...(chosen !== 'br' && { flag: chosen }) }).toString();
    history.replaceState(null, '', `${location.pathname}${query && `?${query}`}${location.hash}`);
  }, 250);
}

function drawSizes() {
  $('#class').textContent = `flag-${chosen}${size.add}`;
  $('#explain').textContent = size.add ? `${size.label} makes it ${size.px}px tall. Any height of Tailwind works.` : 'As tall as the text around it. Pick a size above to fix it.';
  $('#ladder').replaceChildren(...SIZES.map((s) => {
    const i = icon(chosen);
    i.style.height = `${s.px}px`;
    const button = el('button', { type: 'button', value: s.label }, i, el('small', { textContent: s.label }));
    button.ariaPressed = String(s === size);
    return button;
  }));
}
async function choose(code: string) {
  chosen = code;
  const css = await toCss(code);
  if (chosen !== code) return; // another one was chosen in the meantime
  const name = nameOf(code, names());
  $('#name').replaceChildren(el('span', { lang: names(), dir: 'auto', textContent: name }), el('small', { textContent: code.toUpperCase() }));
  drawSizes();
  $('#sentence').replaceChildren(el('span', {}, 'Hello, ', icon(code), ' ', el('bdi', { lang: names(), textContent: name }), '!'));
  $('#css').textContent = css;
  $('#weight').textContent = `${(css.length / 1000).toFixed(1)} kB`;
  for (const b of list.querySelectorAll('button')) b.ariaPressed = String(b.value === code);
  save();
}
function draw() {
  const found = search(input.value, names());
  list.replaceChildren(...found.map((code) => {
    const button = el('button', { type: 'button', value: code }, icon(code), el('span', { lang: names(), dir: 'auto', textContent: nameOf(code, names()) }), el('small', { textContent: code }));
    button.ariaPressed = String(code === chosen);
    return el('li', {}, button);
  }));
  $('#count').textContent = found.length === codes.length ? `${codes.length} flags, by their ISO 3166-1 code` : found.length ? `${found.length} of ${codes.length} flags` : 'No country with this name or code';
  save();
}
function look() {
  const height = $<HTMLInputElement>('#size').value;
  list.style.setProperty('--size', `${height}px`);
  $('#size-text').textContent = `${height}px`;
  for (const name of ['rounded', 'outline']) document.body.classList.toggle(name, $<HTMLInputElement>(`#${name}`).checked);
}

list.addEventListener('click', (e) => { const b = (e.target as Element).closest('button'); if (b) void choose(b.value); });
$('#ladder').addEventListener('click', (e) => {
  const picked = SIZES.find((s) => s.label === (e.target as Element).closest('button')?.value);
  if (!picked) return;
  size = picked;
  drawSizes();
  $(`#ladder [value='${size.label}']`).focus();
});
input.addEventListener('input', draw);
$('.tools').addEventListener('submit', (e) => { e.preventDefault(); const [first] = search(input.value, names()); if (first) void choose(first); });
language.addEventListener('change', () => { draw(); void choose(chosen); });
for (const id of ['size', 'rounded', 'outline']) $(`#${id}`).addEventListener('input', look);

/* Copy */
document.addEventListener('click', async (e) => {
  const button = (e.target as Element).closest<HTMLElement>('[data-copy]');
  if (!button) return;
  const label = (button.dataset.label ??= button.textContent!);
  try {
    await navigator.clipboard.writeText($(button.dataset.copy!).textContent!);
    button.textContent = 'Copied';
  } catch {
    getSelection()?.selectAllChildren($(button.dataset.copy!)); // ready for Ctrl+C
    button.textContent = 'Selected';
  }
  setTimeout(() => { button.textContent = label; }, 1500);
});

/* Theme */
const theme = $('#theme');
const isDark = () => (document.documentElement.dataset.theme ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) === 'dark';
const label = () => { theme.textContent = isDark() ? 'Light' : 'Dark'; };
theme.addEventListener('click', () => {
  const next = isDark() ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try { localStorage.theme = next; } catch {}
  label();
});

label();
look();
draw();
await choose(chosen);
document.body.classList.add('ready');
