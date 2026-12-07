import { configDefaults, defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import {
  changelogContent,
  githubStarsContent,
  pluginCatalogueContent,
  uiCatalogueContent,
} from './vite.config.ts';

const ON_THE_REAL_GLOBALS = [
  'src/components/DownloadsPage/components/DownloadSection/components/DownloadRow/DownloadRow.test.tsx',
  'src/components/DownloadsPage/components/DownloadSection/DownloadSection.test.tsx',
  'src/components/DownloadsPage/components/DownloadSection/components/KodiCard/KodiCard.test.tsx',
  'src/components/HomePage/components/GetStarted/GetStarted.test.tsx',
  'src/components/HomePage/components/HomeHero/components/DownloadDesktop/DownloadDesktop.test.tsx',
  'src/components/PageProblem/PageProblem.test.tsx',
  'src/components/PluginsPage/PluginsPage.test.tsx',
];

export default defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [
    react(),
    changelogContent(),
    githubStarsContent(),
    pluginCatalogueContent(),
    uiCatalogueContent(),
  ],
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
