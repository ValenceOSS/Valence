import { configDefaults, defineConfig } from "vitest/config";
import { loadConfigFromFile } from "vite";
import react from "@vitejs/plugin-react";

const SITE_PLUGINS = new Set([
  "valence-changelog-content",
  "valence-github-stars-content",
  "valence-plugin-catalogue-content",
  "valence-ui-catalogue-content",
]);

const site = await loadConfigFromFile(
  { command: "serve", mode: "test" },
  `${import.meta.dirname}/vite.config.ts`,
  import.meta.dirname,
);

const sitePlugins = (site?.config.plugins ?? [])
  .flat()
  .filter(
    (plugin) =>
      typeof plugin === "object" &&
      plugin !== null &&
      "name" in plugin &&
      SITE_PLUGINS.has(plugin.name),
  );

const ON_THE_REAL_GLOBALS = [
  "src/components/DownloadsPage/components/DownloadSection/DownloadSection.test.tsx",
  "src/components/DownloadsPage/components/DownloadSection/components/KodiCard/KodiCard.test.tsx",
  "src/components/PageProblem/PageProblem.test.tsx",
  "src/components/PluginsPage/PluginsPage.test.tsx",
];

export default defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [react(), ...sitePlugins],
  test: {
    vmMemoryLimit: "512MB",
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/vitest.setup.ts"],
    sequence: { hooks: "list" },
    testTimeout: 20_000,
    projects: [
      {
        extends: true,
        test: {
          name: "vm",
          pool: "vmThreads",
          include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
          exclude: [...configDefaults.exclude, ...ON_THE_REAL_GLOBALS],
        },
      },
      {
        extends: true,
        test: { name: "threads", pool: "threads", include: ON_THE_REAL_GLOBALS },
      },
    ],
    coverage: {
      reporter: ["text", "json-summary"],
      thresholds: { lines: 76, functions: 53, branches: 73, statements: 76 },
    },
  },
});
