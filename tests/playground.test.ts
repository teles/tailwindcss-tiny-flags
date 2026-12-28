import { describe, expect, it } from 'vitest';
import { codes } from '../src/codes.js';
import { toCss } from '../playground/compile.js';
import { nameOf, search } from '../playground/countries.js';

describe('search', () => {
  it.each([['br', 'br'], ['Brasil', 'br'], ['brazil', 'br'], ['Palestina', 'ps'], ['palestine', 'ps'], ['espanha', 'es'], ['España', 'es'], ['Côte', 'ci'], ['cote d', 'ci'], ['korea', 'kr'], ['Etats', 'us'], ['kingdom', 'gb'], ['BRASIL ', 'br']])(
    '%s finds %s', (query, code) => expect(search(query).slice(0, 3)).toContain(code));
  it('puts the exact code first', () => { for (const code of codes) expect(search(code)[0]).toBe(code); });
  it('shows everything when it is empty, by name', () => {
    expect(search('')).toHaveLength(codes.length);
    expect(search('', 'pt')[0]).toBe('af');
  });
  it('finds nothing for nonsense', () => expect(search('qwertyuiop')).toEqual([]));
});
it('uses the usual names', () => {
  expect(nameOf('ps')).toBe('Palestine');
  expect(nameOf('ps', 'pt')).toBe('Palestina');
  expect(nameOf('us')).toBe('United States');
});
it('gives CSS that works without Tailwind', async () => {
  const css = await toCss('ps');
  expect(css).toMatch(/^\.flag-ps \{/);
  expect(css).not.toMatch(/@|--/);
});
