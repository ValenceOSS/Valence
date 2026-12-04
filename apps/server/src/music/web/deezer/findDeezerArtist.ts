import { z } from 'zod';
import { nameKey } from '@ValenceServer/music/nameKey';
import type { MusicWeb } from '@ValenceServer/music/web/createMusicWeb';

const FoundSchema = z.object({
  data: z.array(z.object({ id: z.number().int().positive(), name: z.string() })).catch([]),
});

/**
 * Finds an artist on Deezer by their name, taking only one whose name is the one asked for.
 *
 * @param web - The way out to the web.
 * @param name - The artist.
 * @returns Their Deezer id, or nothing where none is named so.
 */
const findDeezerArtist = async (web: MusicWeb, name: string): Promise<number | null> => {
  const found = FoundSchema.safeParse(
    await web.json(`https://api.deezer.com/search/artist?q=${encodeURIComponent(name)}&limit=5`),
  );

  return found.success
    ? (found.data.data.find((artist) => nameKey(artist.name) === nameKey(name))?.id ?? null)
    : null;
};

export { findDeezerArtist };
