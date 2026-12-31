import { z } from "zod";
import { webNameKey } from "@ValenceServer/music/web/webNameKey";
import { isDeezerPreview } from "@ValenceServer/music/web/deezer/isDeezerPreview";
import { isSoundtrackOf } from "@ValenceServer/onScreen/isSoundtrackOf";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";

const MOST_ALBUMS = 4;

const MOST_SONGS = 60;

const AlbumsSchema = z.object({
  data: z.array(z.object({ id: z.number().int().positive(), title: z.string().catch("") })),
});

const TracksSchema = z.object({
  data: z.array(
    z.object({
      id: z.number().int().positive(),
      title: z.string(),
      artist: z.object({ name: z.string() }),
      preview: z.string().catch(""),
    }),
  ),
});

type SoundtrackSong = {
  id: string;
  title: string;
  artist: string;
  album: string;
  previewUrl: string | null;
};

/**
 * Finds the songs on a film's or a show's soundtracks, from Deezer, each once however many albums
 * it is on.
 *
 * @param web - The way out to the web.
 * @param title - What the film or show is called.
 * @returns The songs, or none where Deezer has no soundtrack of it.
 * @throws Where Deezer could not be asked, so it is asked again another time.
 */
const findSoundtrack = async (web: MusicWeb, title: string): Promise<SoundtrackSong[]> => {
  const albums = AlbumsSchema.safeParse(
    await web.json(
      // oxlint-disable-next-line valence/no-hard-coded-strings -- what Deezer is searched for, not words a person reads
      `https://api.deezer.com/search/album?q=${encodeURIComponent(`${title} soundtrack`)}&limit=25`,
    ),
  );

  const couldNotAsk = () => new Error(`Deezer could not be asked about the soundtrack of ${title}`);

  if (!albums.success) {
    throw couldNotAsk();
  }

  const songs = new Map<string, SoundtrackSong>();

  for (const album of albums.data.data
    .filter((one) => isSoundtrackOf(one.title, title))
    .slice(0, MOST_ALBUMS)) {
    const tracks = TracksSchema.safeParse(
      await web.json(`https://api.deezer.com/album/${album.id.toString()}/tracks?limit=200`),
    );

    if (!tracks.success) {
      throw couldNotAsk();
    }

    for (const track of tracks.data.data) {
      const key = `${webNameKey(track.artist.name)}\n${webNameKey(track.title)}`;

      if (!songs.has(key)) {
        songs.set(key, {
          id: track.id.toString(),
          title: track.title,
          artist: track.artist.name,
          album: album.title,
          previewUrl: isDeezerPreview(track.preview) ? track.preview : null,
        });
      }
    }
  }

  return [...songs.values()].slice(0, MOST_SONGS);
};

export type { SoundtrackSong };

export { findSoundtrack };
