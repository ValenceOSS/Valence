import { configDefaults, defineConfig } from 'vitest/config';

const ON_THE_REAL_GLOBALS = [
  'src/session/askTheServer.test.ts',
  'src/testing/releaseQueryTimers.test.ts',
];

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    vmMemoryLimit: '512MB',
    environment: 'jsdom',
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
      thresholds: { lines: 90, functions: 90, branches: 90, statements: 90 },
    },
  },
});
