import { configDefaults, defineConfig } from 'vitest/config';

const ON_THE_REAL_GLOBALS = [
  'src/functions/useTrackpadPages.test.ts',
  'src/functions/windowBarHeight.test.ts',
  'src/components/Link/Link.test.tsx',
];

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    vmMemoryLimit: '512MB',
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./vitest.setup.ts'],
    sequence: { hooks: 'list' },
    testTimeout: 20_000,
    projects: [
      {
        extends: true,
        test: {
          name: 'vm',
          pool: 'vmThreads',
          include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
          exclude: [...configDefaults.exclude, ...ON_THE_REAL_GLOBALS],
        },
      },
      {
        extends: true,
        test: { name: 'threads', pool: 'threads', include: ON_THE_REAL_GLOBALS },
      },
    ],
    coverage: {
      reporter: ['text', 'json-summary'],
      thresholds: { lines: 90, functions: 90, branches: 83, statements: 90 },
    },
  },
});
