import { defineConfig } from 'vitest/config';

// Vitest empties CSS files unless told otherwise, and the playground reads Tailwind's theme.
export default defineConfig({ test: { css: true, include: ['tests/*.test.ts'] } });
