import { z } from 'zod';
import type { MusicWeb } from '@ValenceServer/music/web/createMusicWeb';

const SimilarSchema = z.object({
  similarartists: z.object({ artist: z.array(z.object({ name: z.string() })).catch([]) }),
});

/**
 * Reads the artists Last.fm finds most like an artist, from what its listeners play together.
 *
 * @param web - The way out to the web.
 * @param key - The Last.fm API key.
 * @param name - The artist.
 * @param limit - How many to read.
 * @returns Their names, closest first, or none where Last.fm could not be asked.
 */
const readLastFmSimilarArtists = async (
  web: MusicWeb,
  key: string,
  name: string,
  limit: number,
): Promise<string[]> => {
  const read = SimilarSchema.safeParse(
    await web.json(
      `https://ws.audioscrobbler.com/2.0/?${new URLSearchParams({
        method: 'artist.getsimilar',
        artist: name,
        api_key: key,
        format: 'json',
        autocorrect: '1',
        limit: limit.toString(),
      }).toString()}`,
    ),
  );

  return read.success ? read.data.similarartists.artist.map((artist) => artist.name) : [];
};

export { readLastFmSimilarArtists };
