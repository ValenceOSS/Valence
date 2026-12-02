import { z } from 'zod';
import { readFromServer } from '@ValenceClient/query/readFromServer';

const ArtistAliasesSchema = z.object({ names: z.array(z.string()) });

/**
 * Reads the names an administrator merged into an artist, which a scan files under it.
 *
 * @param artistId - The artist.
 * @returns The names, alphabetically.
 */
const readArtistAliases = async (artistId: string): Promise<string[]> =>
  (
    await readFromServer(
      `/api/admin/music/artists/${encodeURIComponent(artistId)}/aliases`,
      ArtistAliasesSchema,
    )
  ).names;

export { readArtistAliases };
