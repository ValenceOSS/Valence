import { z } from 'zod';
import type { DeezerSong } from '@ValenceServer/music/web/deezer/DeezerSong';
import type { MusicWeb } from '@ValenceServer/music/web/createMusicWeb';

const FoundSchema = z.object({
  data: z.array(z.object({ id: z.number().int().positive() })).catch([]),
});

const AlbumSchema = z.object({
  title: z.string(),
  cover_medium: z.string().nullable().catch(null),
  tracks: z.object({
    data: z
      .array(z.object({ title: z.string(), artist: z.object({ name: z.string() }) }))
      .catch([]),
  }),
});

/**
 * Reads the songs on a record by its artist and title, from Deezer.
 *
 * @param web - The way out to the web.
 * @param artist - Who it is by.
 * @param title - What it is called.
 * @returns Its songs in order, or none where Deezer does not have it.
 */
const readDeezerAlbumSongs = async (
  web: MusicWeb,
  artist: string,
  title: string,
): Promise<DeezerSong[]> => {
  const found = FoundSchema.safeParse(
    await web.json(
      `https://api.deezer.com/search/album?q=${encodeURIComponent(`artist:"${artist}" album:"${title}"`)}&limit=1`,
    ),
  );
  const albumId = found.success ? found.data.data[0]?.id : undefined;

  if (albumId === undefined) {
    return [];
  }

  const album = AlbumSchema.safeParse(
    await web.json(`https://api.deezer.com/album/${albumId.toString()}`),
  );

  return album.success
    ? album.data.tracks.data.map((track) => ({
        title: track.title,
        artist: track.artist.name,
        album: album.data.title,
        coverUrl: album.data.cover_medium,
      }))
    : [];
};

export { readDeezerAlbumSongs };
