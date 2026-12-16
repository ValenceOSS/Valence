import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { docFrontmatter, docSources, documentation } from './vite.config.ts';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [documentation(), docFrontmatter(), docSources(), react()],
  test: {
    pool: 'vmThreads',
    vmMemoryLimit: '512MB',
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./vitest.setup.ts'],
    sequence: { hooks: 'list' },
    testTimeout: 20_000,
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
    coverage: {
      reporter: ['text', 'json-summary'],
      thresholds: { lines: 90, functions: 90, branches: 83, statements: 90 },
    },
  },
});
