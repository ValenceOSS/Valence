import { defineConfig } from "oxfmt";

export default defineConfig({
  semi: true,
  singleQuote: false,
  trailingComma: "all",
  printWidth: 100,
  tabWidth: 2,
  sortPackageJson: false,
  ignorePatterns: [
    "*.icon/",
    "pnpm-lock.yaml",
    "**/drizzle/**/meta/**",
    "CHANGELOG.md",
    ".release-please-manifest.json",
    "**/*.toml",
  ],
});
