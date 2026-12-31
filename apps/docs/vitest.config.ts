import { defineConfig } from "vitest/config";
import { loadConfigFromFile } from "vite";
import react from "@vitejs/plugin-react";

const SITE_PLUGINS = new Set(["@mdx-js/rollup", "valence-doc-frontmatter", "valence-doc-sources"]);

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

export default defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [...sitePlugins, react()],
  test: {
    pool: "vmThreads",
    vmMemoryLimit: "512MB",
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/vitest.setup.ts"],
    sequence: { hooks: "list" },
    testTimeout: 20_000,
    include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
    coverage: {
      reporter: ["text", "json-summary"],
      thresholds: { lines: 90, functions: 90, branches: 83, statements: 90 },
    },
  },
});
