import { configDefaults, defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

const ON_THE_REAL_GLOBALS = [
  "src/components/PageProblem/PageProblem.test.tsx",
  "src/components/PhoneSignIn/PhoneSignIn.test.tsx",
  "src/components/PluginSurfaceView/PluginSurfaceView.test.tsx",
  "src/passkeys/isPasskeySupported.test.ts",
  "src/playback/engine/createMediaFeed.test.ts",
  "src/playback/engine/createThroughputMeter.test.ts",
  "src/playback/probeThroughput.test.ts",
];

export default defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [react()],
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
      thresholds: { lines: 84, functions: 77, branches: 78, statements: 84 },
    },
  },
});
