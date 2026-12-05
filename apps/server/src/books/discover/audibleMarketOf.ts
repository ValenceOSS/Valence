/* oxlint-disable valence/no-hard-coded-strings -- Audible's own host names and language values, read by Audible rather than by people */
type AudibleMarket = { host: string; language: string };

const MARKETS: Readonly<Record<string, AudibleMarket>> = {
  US: { host: 'api.audible.com', language: 'english' },
  GB: { host: 'api.audible.co.uk', language: 'english' },
  IE: { host: 'api.audible.co.uk', language: 'english' },
  CA: { host: 'api.audible.ca', language: 'english' },
  AU: { host: 'api.audible.com.au', language: 'english' },
  NZ: { host: 'api.audible.com.au', language: 'english' },
  IN: { host: 'api.audible.in', language: 'english' },
  DE: { host: 'api.audible.de', language: 'german' },
  AT: { host: 'api.audible.de', language: 'german' },
  CH: { host: 'api.audible.de', language: 'german' },
  FR: { host: 'api.audible.fr', language: 'french' },
  IT: { host: 'api.audible.it', language: 'italian' },
  ES: { host: 'api.audible.es', language: 'spanish' },
  JP: { host: 'api.audible.co.jp', language: 'japanese' },
};

/**
 * Which of Audible's stores a server in a country reads, and the language of the books it keeps, so
 * release dates and best sellers are those of where the household lives. A country Audible has no
 * store for reads the American one.
 *
 * @param region - The server's country, as two letters.
 * @returns The store.
 */
const audibleMarketOf = (region: string): AudibleMarket =>
  MARKETS[region.toUpperCase()] ?? { host: 'api.audible.com', language: 'english' };

export type { AudibleMarket };

export { audibleMarketOf };
