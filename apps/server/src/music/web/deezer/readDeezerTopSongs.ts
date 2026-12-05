import { z } from 'zod';
import { DeezerTrackSchema } from '@ValenceServer/music/web/deezer/DeezerTrackSchema';
import { songOfDeezerTrack } from '@ValenceServer/music/web/deezer/songOfDeezerTrack';
import type { DeezerSong } from '@ValenceServer/music/web/deezer/DeezerSong';
import type { MusicWeb } from '@ValenceServer/music/web/createMusicWeb';

const TopSchema = z.object({ data: z.array(DeezerTrackSchema.nullable().catch(null)).catch([]) });

/**
 * Reads an artist's most listened-to songs on Deezer, most listened-to first.
 *
 * @param web - The way out to the web.
 * @param artistId - The artist's Deezer id.
 * @param limit - How many to read.
 * @returns The songs.
 */
const readDeezerTopSongs = async (
  web: MusicWeb,
  artistId: number,
  limit: number,
): Promise<DeezerSong[]> => {
  const read = TopSchema.safeParse(
    await web.json(
      `https://api.deezer.com/artist/${artistId.toString()}/top?limit=${limit.toString()}`,
    ),
  );

  return read.success
    ? read.data.data.flatMap((track) => (track === null ? [] : [songOfDeezerTrack(track)]))
    : [];
};

export { readDeezerTopSongs };
