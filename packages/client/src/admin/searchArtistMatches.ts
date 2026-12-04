import { searchSayingWhy } from '@ValenceClient/admin/searchSayingWhy';
import { MusicMatchListSchema } from '@ValenceClient/admin/MusicMatchListSchema';
import type { MusicCatalogueHit } from '@ValenceContracts/schemas/MediaRequest';

/**
 * Searches MusicBrainz for which artist one in the library really is.
 *
 * @param query - What to search for.
 * @returns What was found, or why it could not be searched.
 */
const searchArtistMatches = (query: string): Promise<MusicCatalogueHit[] | { problem: string }> =>
  searchSayingWhy(
    `/api/admin/music/artists/matches?${new URLSearchParams({ q: query }).toString()}`,
    MusicMatchListSchema,
  );

export { searchArtistMatches };
