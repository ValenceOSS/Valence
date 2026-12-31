import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    testTimeout: 15_000,
    setupFiles: ["./src/vitest.setup.ts"],
    sequence: { hooks: "list" },
    include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
    coverage: {
      reporter: ["text", "json-summary"],
      thresholds: { lines: 90, functions: 83, branches: 81, statements: 90 },
    },
  },
});
