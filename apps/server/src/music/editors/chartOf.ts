const CHART = /^Top (\d+): (.+)$/u;

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

const CALLED = new Map<string, string>([
  ['usa', 'US'],
  ['us', 'US'],
  ['uk', 'GB'],
  ['uae', 'AE'],
  ['southkorea', 'KR'],
  ['russia', 'RU'],
  ['vietnam', 'VN'],
  ['turkey', 'TR'],
  ['türkiye', 'TR'],
  ['czechrepublic', 'CZ'],
  ['hongkong', 'HK'],
  ['taiwan', 'TW'],
]);

type Chart = {
  size: number;
  place: string;
  country: string | null;
  isCity: boolean;
};

/**
 * A place's name as it is matched: lower-case letters alone, "&" read as "and", so spacing and
 * stops do not matter.
 *
 * @param name - The name.
 * @returns The key.
 */
const keyOf = (name: string): string =>
  name
    .toLocaleLowerCase('en')
    .replaceAll('&', 'and')
    .replace(/[^\p{L}]/gu, '');

/**
 * Every country's two-letter code under the English name it goes by, as names are matched.
 *
 * @returns The codes by name.
 */
const countriesByName = (): Map<string, string> => {
  const names = new Intl.DisplayNames(['en'], { type: 'region' });
  const found = new Map<string, string>();

  for (const first of LETTERS) {
    for (const second of LETTERS) {
      const code = `${first}${second}`;
      const name = names.of(code);

      if (name !== undefined && name !== code) {
        found.set(keyOf(name), code);
      }
    }
  }

  return found;
};

let named: Map<string, string> | null = null;

/**
 * Reads a chart playlist's name — "Top 100: Nigeria" — into how long the chart is, the place it is
 * of, and that place's two-letter country code where it is a country; the world's chart, "Global",
 * has no country, and any other place, such as "Top 25: Manchester", is taken to be a city.
 *
 * @param title - The playlist's name.
 * @returns The chart, or nothing where the name is not a chart's.
 */
const chartOf = (title: string): Chart | null => {
  const found = CHART.exec(title.trim());
  const size = found?.[1];
  const place = found?.[2]?.trim();

  if (size === undefined || place === undefined || place === '') {
    return null;
  }

  named ??= countriesByName();

  const key = keyOf(place);

  if (key === 'global') {
    return { size: Number(size), place, country: null, isCity: false };
  }

  const country = CALLED.get(key) ?? named.get(key);

  return country === undefined
    ? { size: Number(size), place, country: null, isCity: true }
    : { size: Number(size), place, country, isCity: false };
};

export type { Chart };

export { chartOf };
