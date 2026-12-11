import { readFromServer } from '@ValenceClient/query/readFromServer';
import { MusicPreferencesSchema } from '@ValenceContracts/schemas/MusicPreferences';
import type { MusicPreferences } from '@ValenceContracts/schemas/MusicPreferences';

/**
 * Reads what this profile chose for its music: its country, and how its music home is laid out.
 *
 * @returns What it chose.
 */
const fetchMusicPreferences = (): Promise<MusicPreferences> =>
  readFromServer('/api/music/preferences', MusicPreferencesSchema);

export { fetchMusicPreferences };
