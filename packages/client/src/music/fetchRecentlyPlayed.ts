import { readFromServer } from '@ValenceClient/query/readFromServer';
import { MIX_KINDS } from '@ValenceContracts/schemas/MusicMix';
import { MusicRecentlyPlayedSchema } from '@ValenceContracts/schemas/MusicRecentlyPlayed';
import type { MusicRecentlyPlayedItem } from '@ValenceContracts/schemas/MusicRecentlyPlayed';

/**
 * Reads the places this profile played music from lately — albums, artists, playlists, mixes and
 * its liked songs — the latest first, each once.
 *
 * @returns What was played lately.
 */
const fetchRecentlyPlayed = async (): Promise<MusicRecentlyPlayedItem[]> =>
  (
    await readFromServer(
      `/api/music/recently-played?kinds=${MIX_KINDS.join(',')}`,
      MusicRecentlyPlayedSchema,
    )
  ).items;

export { fetchRecentlyPlayed };
