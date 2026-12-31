import { z } from "zod";
import { JsonValueSchema } from "@ValenceContracts/schemas/JsonValue";
import type { ImportedList } from "@ValenceServer/playlists/import/ImportedSong";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";
import { DeezerTrackSchema } from "@ValenceServer/music/web/deezer/DeezerTrackSchema";
import { secondsOf } from "@ValenceServer/playlists/import/secondsOf";
import { seconds } from "@ValenceServer/playlists/import/seconds";

const LINK = /deezer\.com\/(?:[a-z]{2}\/)?playlist\/(\d+)/i;

const PlaylistSchema = z.object({
  title: z.string().nullable().catch(null),
  tracks: z.object({ data: z.array(JsonValueSchema).catch([]) }),
});

/**
 * Reads the songs of a public Deezer playlist from its link, through Deezer's open API, which needs
 * no key.
 *
 * @param web - The way out to the web.
 * @param link - The playlist's link.
 * @returns The list, or null where it is not a Deezer playlist's link or could not be read.
 */
const readDeezerPlaylist = async (web: MusicWeb, link: string): Promise<ImportedList | null> => {
  const id = LINK.exec(link)?.[1];

  if (id === undefined) {
    return null;
  }

  const read = PlaylistSchema.safeParse(
    await web.json(`https://api.deezer.com/playlist/${id}?limit=2000`),
  );

  if (!read.success) {
    return null;
  }

  let skipped = 0;
  const songs = read.data.tracks.data.flatMap((item) => {
    const track = DeezerTrackSchema.safeParse(item);

    if (!track.success) {
      skipped += 1;

      return [];
    }

    return [
      {
        title: track.data.title,
        artist: track.data.artist.name,
        album: track.data.album?.title ?? null,
        ...seconds(secondsOf(track.data.duration)),
      },
    ];
  });

  return { name: read.data.title, songs, skipped };
};

export { readDeezerPlaylist };
