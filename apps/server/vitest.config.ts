import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    environment: "node",
    setupFiles: ["./src/vitest.setup.ts"],
    include: ["src/**/*.test.ts"],
    exclude: [...configDefaults.exclude, "**/mysql/**"],
    env: {
      NODE_ENV: "production",
    },
    coverage: {
      reporter: ["text", "json-summary"],
      exclude: ["src/db/postgres/Schema.ts", "src/jobs/createInertJobQueue.ts"],
      thresholds: { lines: 88, functions: 86, branches: 79, statements: 88 },
    },
  },
});
