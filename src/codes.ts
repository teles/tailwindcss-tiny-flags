import { FLAGS } from './flags.js';

/** The ISO 3166-1 alpha-2 codes that have a flag, in lowercase and in alphabetical order. */
export const codes: readonly string[] = Object.keys(FLAGS).sort();
