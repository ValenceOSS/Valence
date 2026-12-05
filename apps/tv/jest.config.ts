import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import theExpoPreset from 'jest-expo/jest-preset.js';
import type { Config } from 'jest';

const ROOT = join(import.meta.dirname, '..', '..');

const PUBLISHED_AS_MODULES = ['@keyline-icons', 'uqr'];

const TypeScriptPathsSchema = z.object({
  compilerOptions: z.object({ paths: z.record(z.string(), z.array(z.string())) }),
});

const ExpoPresetSchema = z.object({ transformIgnorePatterns: z.array(z.string()).default([]) });

/**
 * The workspace aliases, as Jest wants them, read out of the same file TypeScript reads rather than
 * listed again here, so an alias added for a new component reaches the tests too.
 *
 * @returns A mapping from each alias to where it actually is.
 */
const theWorkspaceAliases = (): Record<string, string> => {
  const read = TypeScriptPathsSchema.parse(
    JSON.parse(readFileSync(join(ROOT, 'tsconfig.paths.json'), 'utf8')),
  );

  return Object.fromEntries(
    Object.entries(read.compilerOptions.paths).map(([alias, [target]]) => [
      `^${alias.replace('/*', '')}/(.*)$`,
      `<rootDir>/../../${(target ?? '').replace('./', '').replace('/*', '')}/$1`,
    ]),
  );
};

/**
 * What Jest may leave untransformed: Expo's answer, plus the few dependencies that ship only as
 * modules and so have to be compiled rather than required.
 *
 * @returns The patterns, with those modules folded into Expo's own.
 */
const whatNeedsCompiling = (): string[] =>
  ExpoPresetSchema.parse(theExpoPreset).transformIgnorePatterns.map((pattern) =>
    pattern.includes('.pnpm')
      ? pattern.replace('(?!(.pnpm', `(?!(.pnpm|${PUBLISHED_AS_MODULES.join('|')}`)
      : pattern,
  );

const EACH_TELEVISION: Config = {
  cacheDirectory: '<rootDir>/.jest-cache',
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'mjs', 'json', 'node'],
  transform: {
    '^.+\\.[jt]sx?$': ['babel-jest', { presets: ['babel-preset-expo'] }],
    '^.+\\.mjs$': ['babel-jest', { presets: ['babel-preset-expo'] }],
  },
  moduleNameMapper: {
    '^react$': '<rootDir>/node_modules/react',
    '^react/(.*)$': '<rootDir>/node_modules/react/$1',
    '^react-native$': '<rootDir>/node_modules/react-native',
    '^react-native/(.*)$': '<rootDir>/node_modules/react-native/$1',
    '^@tanstack/react-query$': '<rootDir>/node_modules/@tanstack/react-query',
    ...theWorkspaceAliases(),
  },
  transformIgnorePatterns: whatNeedsCompiling(),
  setupFiles: ['<rootDir>/jest.setup.ts'],
  setupFilesAfterEnv: ['<rootDir>/jest.beforeEach.ts'],
  roots: ['<rootDir>', '<rootDir>/../../packages/native/src'],
  testMatch: [
    '<rootDir>/src/**/*.test.ts',
    '<rootDir>/src/**/*.test.tsx',
    '<rootDir>/../../packages/native/src/**/*.test.ts',
    '<rootDir>/../../packages/native/src/**/*.test.tsx',
  ],
};

const ONLY_IN_A_BROWSER = ['\\.web\\.test\\.tsx?$'];

const config: Config = {
  projects: [
    {
      ...EACH_TELEVISION,
      displayName: 'tvOS',
      preset: 'jest-expo/ios',
      testPathIgnorePatterns: ONLY_IN_A_BROWSER,
    },
    {
      ...EACH_TELEVISION,
      displayName: 'Android TV',
      preset: 'jest-expo/android',
      testPathIgnorePatterns: ONLY_IN_A_BROWSER,
    },
    {
      ...EACH_TELEVISION,
      displayName: 'TV browser',
      preset: 'jest-expo/web',
      moduleNameMapper: {
        ...EACH_TELEVISION.moduleNameMapper,
        '^react-native$': '<rootDir>/node_modules/react-native-web',
        '^react-native/(.*)$': '<rootDir>/node_modules/react-native-web/$1',
      },
      testMatch: ['<rootDir>/src/**/*.web.test.ts', '<rootDir>/src/**/*.web.test.tsx'],
    },
  ],
  coverageReporters: ['text', 'json-summary'],
  collectCoverageFrom: ['src/**/*.{ts,tsx}', '!src/**/*.types.ts', '!src/testing/**'],
  testTimeout: 20_000,
};

export default config;
