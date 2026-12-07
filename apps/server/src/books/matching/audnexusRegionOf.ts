/* oxlint-disable valence/no-hard-coded-strings -- Audnexus's own region codes and Audible's host names, read by machines rather than by people */
import type { AudibleMarket } from '@ValenceServer/books/discover/audibleMarketOf';

const REGIONS: Readonly<Record<string, string>> = {
  'api.audible.com': 'us',
  'api.audible.co.uk': 'uk',
  'api.audible.ca': 'ca',
  'api.audible.com.au': 'au',
  'api.audible.in': 'in',
  'api.audible.de': 'de',
  'api.audible.fr': 'fr',
  'api.audible.it': 'it',
  'api.audible.es': 'es',
  'api.audible.co.jp': 'jp',
};

/**
 * The region Audnexus files an Audible store's books and authors under, the American one where it
 * keeps none of its own.
 *
 * @param market - The Audible store.
 * @returns The region, such as `uk`.
 */
const audnexusRegionOf = (market: AudibleMarket): string => REGIONS[market.host] ?? 'us';

export { audnexusRegionOf };
