import { readFromServer } from '@ValenceClient/query/readFromServer';
import { HomePreferencesSchema } from '@ValenceContracts/schemas/HomePreferences';
import type { HomePreferences } from '@ValenceContracts/schemas/HomePreferences';

/**
 * Reads what this profile keeps off its home page: libraries and genres.
 *
 * @returns What it keeps off.
 */
const fetchHomePreferences = (): Promise<HomePreferences> =>
  readFromServer('/api/home-preferences', HomePreferencesSchema);

export { fetchHomePreferences };
