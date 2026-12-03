import { z } from 'zod';
import type { MusicWeb } from '@ValenceServer/music/web/createMusicWeb';

const RelatedSchema = z.object({
  data: z.array(z.object({ id: z.number().int().positive(), name: z.string() })).catch([]),
});

/**
 * Reads the artists Deezer says people who listen to an artist also listen to.
 *
 * @param web - The way out to the web.
 * @param artistId - The artist's Deezer id.
 * @param limit - How many to read.
 * @returns The related artists, closest first.
 */
const readDeezerRelatedArtists = async (
  web: MusicWeb,
  artistId: number,
  limit: number,
): Promise<{ id: number; name: string }[]> => {
  const read = RelatedSchema.safeParse(
    await web.json(
      `https://api.deezer.com/artist/${artistId.toString()}/related?limit=${limit.toString()}`,
    ),
  );

  return read.success ? read.data.data : [];
};

export { readDeezerRelatedArtists };
