import { codes } from '../src/codes.js';

export const LANGUAGES = { en: 'English', pt: 'Português', es: 'Español', fr: 'Français', ar: 'العربية' };
export type Language = keyof typeof LANGUAGES;

/** The browser already knows the name of every country in every language. */
const long = Object.fromEntries(Object.keys(LANGUAGES).map((l) => [l, new Intl.DisplayNames(l, { type: 'region' })])) as Record<Language, Intl.DisplayNames>;
const short = Object.fromEntries(Object.keys(LANGUAGES).map((l) => [l, new Intl.DisplayNames(l, { type: 'region', style: 'short' })])) as Record<Language, Intl.DisplayNames>;
/** The usual name of these is the short one: `Palestine`, `Hong Kong`. Of others, it is an abbreviation: `US`. */
const SHORT = ['ps', 'hk', 'mo'];
export const nameOf = (code: string, language: Language = 'en') => (SHORT.includes(code) ? short : long)[language].of(code.toUpperCase()) ?? code;

const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const index = codes.map((code) => ({ code, names: (Object.keys(LANGUAGES) as Language[]).map((l) => plain(nameOf(code, l))) }));
/** Finds by code or by name, in any of the languages and without accents. The best matches come first. */
export function search(query: string, language: Language = 'en'): string[] {
  const text = plain(query.trim());
  const rank = ({ code, names }: (typeof index)[number]) => {
    if (code === text) return 0;
    if (names.some((n) => n.startsWith(text))) return 1;
    if (names.some((n) => n.split(/[\s-]/).some((word) => word.startsWith(text)))) return 2;
    return names.some((n) => n.includes(text)) ? 3 : 4;
  };
  const byName = new Intl.Collator(language);
  return index.map((c) => ({ code: c.code, rank: text ? rank(c) : 1 })).filter((c) => c.rank < 4)
    .sort((a, b) => a.rank - b.rank || byName.compare(nameOf(a.code, language), nameOf(b.code, language))).map((c) => c.code);
}
