import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [react()],
  test: {
    environment: 'jsdom',
    isolate: false,
    pool: 'threads',
    globals: true,
    setupFiles: ['./vitest.setup.ts'],
    sequence: { hooks: 'list' },
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
    testTimeout: 20_000,
    coverage: {
      reporter: ['text', 'json-summary'],
      thresholds: { lines: 90, functions: 83, branches: 84, statements: 90 },
    },
  },
});
