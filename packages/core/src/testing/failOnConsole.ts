type TestHook = (run: () => void) => void;

type Hooks = { beforeEach: TestHook; afterEach: TestHook };

type Said = { level: 'error' | 'warn'; words: string };

/**
 * Fails any test that writes to `console.error` or `console.warn`, other than what `expected`
 * matches, so a warning is fixed where it starts instead of scrolling past in a test run.
 *
 * Each line is still printed as it is said, so the failing test shows where it came from. The
 * runner's own hooks are passed in, so Vitest and Jest share this.
 *
 * @param hooks - The test runner's `beforeEach` and `afterEach`.
 * @param console - The console to watch.
 * @param expected - Patterns for lines a package knows it prints and has not yet been able to stop.
 */
const failOnConsole = (
  { beforeEach, afterEach }: Hooks,
  console: Pick<Console, 'error' | 'warn'>,
  expected: readonly RegExp[] = [],
): void => {
  const said: Said[] = [];
  const realError = console.error;
  const realWarn = console.warn;

  const listen =
    (level: Said['level'], print: Console['error']) =>
    (...words: Parameters<Console['error']>) => {
      const line = words.map(String).join(' ');

      if (!expected.some((pattern) => pattern.test(line))) {
        said.push({ level, words: line });
      }

      print(...words);
    };

  beforeEach(() => {
    said.length = 0;
    console.error = listen('error', realError);
    console.warn = listen('warn', realWarn);
  });

  afterEach(() => {
    console.error = realError;
    console.warn = realWarn;

    if (said.length > 0) {
      const lines = said.map(({ level, words }) => `console.${level}: ${words.split('\n')[0]}`);

      said.length = 0;
      throw new Error(`This test wrote to the console:\n${lines.join('\n')}`);
    }
  });
};

export { failOnConsole };
