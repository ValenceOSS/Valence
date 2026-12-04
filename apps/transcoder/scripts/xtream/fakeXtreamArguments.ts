type FakeXtreamAccount = 'active' | 'expired' | 'disabled';

type FakeXtream =
  | {
      kind: 'serve';
      port: number;
      username: string;
      password: string;
      channels: number;
      categories: number;
      connections: number;
      account: FakeXtreamAccount;
      redirects: boolean;
      delayMs: number;
    }
  | { kind: 'refused'; message: string };

const ACCOUNTS: readonly FakeXtreamAccount[] = ['active', 'expired', 'disabled'];

const NUMBERS = {
  '--port': { most: 65_535, least: 1 },
  '--channels': { most: 200_000, least: 1 },
  '--categories': { most: 5000, least: 1 },
  '--connections': { most: 100, least: 1 },
  '--delay': { most: 120_000, least: 0 },
} as const;

const USAGE = [
  'Usage: pnpm xtream:fake [options]',
  '',
  'Serves a stand-in Xtream provider on this machine: the account, live categories and channels',
  'through player_api.php, a guide through xmltv.php, a logo for most channels, and every channel',
  'as a live MPEG-TS test pattern that names it and shows the time. Add it to Valence with the',
  'address it prints and the username and password below.',
  '',
  'Options:',
  '  --port <n>            Where it listens. 8440 unless given.',
  '  --username <name>     The account name. valence unless given.',
  '  --password <word>     The account password. valence unless given.',
  '  --channels <n>        How many live channels it lists, up to 200000. 120 unless given.',
  '  --categories <n>      How many categories they are spread over. 12 unless given.',
  '  --connections <n>     How many streams the account may have open at once. 2 unless given.',
  '  --account <state>     active, expired or disabled. active unless given.',
  '  --redirects           Sends each stream request on to a one-time address first, as many',
  '                        providers do.',
  '  --delay <ms>          How long every API and guide answer waits before it is sent.',
].join('\n');

/**
 * Reads a whole number option's value, written in plain digits, refusing anything else.
 *
 * @param name - The option.
 * @param value - What was given after it.
 * @returns The number, or why it is refused.
 */
const wholeNumber = (
  name: keyof typeof NUMBERS,
  value: string | undefined,
): number | { message: string } => {
  const { least, most } = NUMBERS[name];
  const asked = value !== undefined && /^\d+$/u.test(value) ? Number(value) : Number.NaN;

  return Number.isInteger(asked) && asked >= least && asked <= most
    ? asked
    : { message: `${name} takes a whole number from ${least.toString()} to ${most.toString()}.` };
};

/**
 * Whether an argument names one of the whole number options.
 *
 * @param argument - The argument.
 * @returns Whether it does.
 */
const isNumberOption = (argument: string): argument is keyof typeof NUMBERS =>
  Object.hasOwn(NUMBERS, argument);

/**
 * Whether a value names one of the account states.
 *
 * @param value - The value.
 * @returns Whether it does.
 */
const isAccount = (value: string | undefined): value is FakeXtreamAccount =>
  ACCOUNTS.some((account) => account === value);

/**
 * Reads how `xtream:fake` should behave: where it listens, the account it accepts and the state
 * that account is in, how many channels and categories it lists, how many streams it lets open at
 * once, and whether it sends streams on or answers slowly. An option it does not know is refused,
 * so that a mistyped one is never quietly ignored.
 *
 * @param argv - The arguments after the script's own name.
 * @returns How to serve, or why it will not.
 */
const fakeXtreamArguments = (argv: readonly string[]): FakeXtream => {
  const asked: Omit<Extract<FakeXtream, { kind: 'serve' }>, 'kind'> = {
    port: 8440,
    username: 'valence',
    password: 'valence',
    channels: 120,
    categories: 12,
    connections: 2,
    account: 'active',
    redirects: false,
    delayMs: 0,
  };

  for (let at = 0; at < argv.length; at += 1) {
    const argument = argv[at] ?? '';
    const value = argv[at + 1];

    if (argument === '--help' || argument === '-h') {
      return { kind: 'refused', message: USAGE };
    }

    if (isNumberOption(argument)) {
      const read = wholeNumber(argument, value);

      if (typeof read !== 'number') {
        return { kind: 'refused', message: read.message };
      }

      if (argument === '--port') {
        asked.port = read;
      } else if (argument === '--channels') {
        asked.channels = read;
      } else if (argument === '--categories') {
        asked.categories = read;
      } else if (argument === '--connections') {
        asked.connections = read;
      } else {
        asked.delayMs = read;
      }

      at += 1;
    } else if (argument === '--username' || argument === '--password') {
      if (value === undefined || !/^[\w.-]{1,64}$/u.test(value)) {
        return {
          kind: 'refused',
          message: `${argument} takes up to 64 letters, digits, dots, dashes or underscores.`,
        };
      }

      if (argument === '--username') {
        asked.username = value;
      } else {
        asked.password = value;
      }

      at += 1;
    } else if (argument === '--account') {
      if (!isAccount(value)) {
        return { kind: 'refused', message: `--account takes one of ${ACCOUNTS.join(', ')}.` };
      }

      asked.account = value;
      at += 1;
    } else if (argument === '--redirects') {
      asked.redirects = true;
    } else {
      return { kind: 'refused', message: `${argument} is not an option.\n\n${USAGE}` };
    }
  }

  return asked.categories > asked.channels
    ? { kind: 'refused', message: '--categories cannot be more than --channels.' }
    : { kind: 'serve', ...asked };
};

export type { FakeXtream, FakeXtreamAccount };

export { fakeXtreamArguments };
