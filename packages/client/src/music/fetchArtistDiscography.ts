import { readFromServer } from '@ValenceClient/query/readFromServer';
import { ArtistDiscographySchema } from '@ValenceContracts/schemas/ArtistDiscography';
import type { ArtistDiscography } from '@ValenceContracts/schemas/ArtistDiscography';

/**
 * Reads everything an artist in the library has put out, and which of it the library holds.
 *
 * @param artistId - The artist, as the library knows them.
 * @param signal - What stops the request once their page is left.
 * @returns The discography.
 */
const fetchArtistDiscography = (
  artistId: string,
  signal: AbortSignal | null = null,
): Promise<ArtistDiscography> =>
  readFromServer(
    `/api/music/artists/${encodeURIComponent(artistId)}/discography`,
    ArtistDiscographySchema,
    {},
    signal,
  );

export { fetchArtistDiscography };
