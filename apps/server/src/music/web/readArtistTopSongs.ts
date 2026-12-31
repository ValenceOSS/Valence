import { z } from "zod";
import { nameKey } from "@ValenceServer/music/nameKey";
import { findDeezerArtist } from "@ValenceServer/music/web/deezer/findDeezerArtist";
import { deezerPreviewUrl } from "@ValenceServer/music/web/deezer/deezerPreviewUrl";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";

const SONGS_ASKED = 60;

const SONGS_KEPT = 50;

const TopSchema = z.object({
  data: z
    .array(
      z.object({
        id: z.number().int().positive(),
        title: z.string().catch(""),
        title_short: z.string().catch(""),
        duration: z.number().nonnegative().nullable().catch(null),
        preview: z.string().catch(""),
        album: z
          .object({
            title: z.string().nullable().catch(null),
            cover_xl: z.string().nullable().catch(null),
            record_type: z.string().nullable().catch(null),
          })
          .nullable()
          .catch(null),
      }),
    )
    .catch([]),
});

type TopSong = {
  title: string;
  album: string | null;
  albumType: "single" | "ep" | null;
  seconds: number | null;
  previewUrl: string | null;
  coverUrl: string | null;
};

/**
 * An artist's fifty most played songs on Deezer, most played first, each named once however many records
 * carry it, with the record it is from and whether that is a single or an EP, how long it lasts,
 * where its short preview plays from through this server, and its cover at Deezer.
 *
 * @param web - The way out to the web.
 * @param artist - The artist's name.
 * @returns Their songs, or none where Deezer does not know them.
 */
const readArtistTopSongs = async (web: MusicWeb, artist: string): Promise<TopSong[]> => {
  const artistId = await findDeezerArtist(web, artist);

  if (artistId === null) {
    return [];
  }

  const read = TopSchema.safeParse(
    await web.json(
      `https://api.deezer.com/artist/${artistId.toString()}/top?limit=${SONGS_ASKED.toString()}`,
    ),
  );
  const songs = (read.success ? read.data.data : [])
    .map((one) => ({ ...one, title: one.title_short === "" ? one.title : one.title_short }))
    .filter((one) => one.title !== "");

  return songs
    .filter(
      (one, at) => songs.findIndex((other) => nameKey(other.title) === nameKey(one.title)) === at,
    )
    .slice(0, SONGS_KEPT)
    .map((one) => ({
      title: one.title,
      album: one.album?.title ?? null,
      albumType:
        one.album?.record_type === "single"
          ? "single"
          : one.album?.record_type === "ep"
            ? "ep"
            : null,
      seconds: one.duration,
      previewUrl: one.preview === "" ? null : deezerPreviewUrl(one.id),
      coverUrl: one.album?.cover_xl ?? null,
    }));
};

export type { TopSong };

export { readArtistTopSongs };
