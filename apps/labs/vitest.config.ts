import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import mdx from '@mdx-js/rollup';
import remarkGfm from 'remark-gfm';
import { apiData } from './scripts/apiData';
import { demoSource } from './scripts/demoSource';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [
    apiData(),
    demoSource(),
    { enforce: 'pre', ...mdx({ remarkPlugins: [remarkGfm], providerImportSource: undefined }) },
    react({ include: /\.(mdx|tsx?)$/ }),
  ],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./vitest.setup.ts'],
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx', 'scripts/**/*.test.ts'],
    css: false,
    coverage: { reporter: ['text', 'json-summary'] },
  },
});
