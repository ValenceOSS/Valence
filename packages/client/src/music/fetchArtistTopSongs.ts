import { readFromServer } from '@ValenceClient/query/readFromServer';
import { ArtistTopSongsSchema } from '@ValenceContracts/schemas/ArtistTopSongs';
import type { ArtistTopSongs } from '@ValenceContracts/schemas/ArtistTopSongs';

/**
 * Reads an artist's most played songs on Apple Music, with the library's copy of each it has and
 * where each one's preview plays.
 *
 * @param artist - The artist's name.
 * @param signal - Told when nobody wants the answer any more.
 * @returns Their songs.
 */
const fetchArtistTopSongs = (
  artist: string,
  signal: AbortSignal | null = null,
): Promise<ArtistTopSongs> =>
  readFromServer(
    `/api/music/catalogue/top-songs?${new URLSearchParams({ artist }).toString()}`,
    ArtistTopSongsSchema,
    {},
    signal,
  );

export { fetchArtistTopSongs };
