import { readFromServer } from '@ValenceClient/query/readFromServer';
import { ArtistDiscographySchema } from '@ValenceContracts/schemas/ArtistDiscography';
import type { ArtistDiscography } from '@ValenceContracts/schemas/ArtistDiscography';

/**
 * Reads everything an artist in the library has put out, and which of it the library holds.
 *
 * @param artistId - The artist, as the library knows them.
 * @returns The discography.
 */
const fetchArtistDiscography = (artistId: string): Promise<ArtistDiscography> =>
  readFromServer(
    `/api/music/artists/${encodeURIComponent(artistId)}/discography`,
    ArtistDiscographySchema,
  );

export { fetchArtistDiscography };
