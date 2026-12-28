import plugin from 'tailwindcss/plugin';
import { FLAGS } from './flags.js';

/** Inside `:where()`, so that any other class wins: `h-6`, `hidden`, `absolute`, `align-middle`. */
const DEFAULTS = {
  position: 'relative',
  display: 'inline-block',
  height: '1em',
  'aspect-ratio': '3 / 2',
  'vertical-align': '-0.125em',
  overflow: 'hidden',
  'flex-shrink': '0',
};

const tinyFlags: ReturnType<typeof plugin> = plugin(({ matchUtilities }) => {
  matchUtilities(
    {
      flag: (code) => {
        const styles = Object.hasOwn(FLAGS, code) && FLAGS[code];
        // Forced colors and printing would otherwise erase the backgrounds.
        return styles ? { ':where(&)': DEFAULTS, 'forced-color-adjust': 'none', 'print-color-adjust': 'exact', ...styles } : [];
      },
    },
    { values: Object.fromEntries(Object.keys(FLAGS).map((code) => [code, code])) },
  );
});

export default tinyFlags;
