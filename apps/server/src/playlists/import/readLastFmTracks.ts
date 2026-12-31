import { z } from "zod";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";
import type { ImportedList } from "@ValenceServer/playlists/import/ImportedSong";
import { secondsOf } from "@ValenceServer/playlists/import/secondsOf";
import { seconds } from "@ValenceServer/playlists/import/seconds";

const MOST_LOVED = 1000;

const MOST_TOP = 200;

const TrackSchema = z
  .object({
    name: z.string(),
    artist: z.object({ name: z.string() }),
    duration: z.union([z.string(), z.number()]).optional().catch(undefined),
  })
  .nullable()
  .catch(null);

const LovedSchema = z.object({ lovedtracks: z.object({ track: z.array(TrackSchema).catch([]) }) });

const TopSchema = z.object({ toptracks: z.object({ track: z.array(TrackSchema).catch([]) }) });

/**
 * Reads a Last.fm user's loved tracks, or the tracks they have played most of all, since Last.fm
 * keeps no playlists of its own to read any more.
 *
 * @param web - The way out to the web.
 * @param key - The Last.fm API key.
 * @param user - Their Last.fm name.
 * @param list - Which list.
 * @returns The list, or null where Last.fm could not be asked.
 */
const readLastFmTracks = async (
  web: MusicWeb,
  key: string,
  user: string,
  list: "loved" | "top",
): Promise<ImportedList | null> => {
  const answer = await web.json(
    `https://ws.audioscrobbler.com/2.0/?${new URLSearchParams({
      method: list === "loved" ? "user.getlovedtracks" : "user.gettoptracks",
      user,
      api_key: key,
      format: "json",
      period: "overall",
      limit: (list === "loved" ? MOST_LOVED : MOST_TOP).toString(),
    }).toString()}`,
  );
  const loved = LovedSchema.safeParse(answer);
  const top = TopSchema.safeParse(answer);
  const tracks =
    list === "loved"
      ? loved.success
        ? loved.data.lovedtracks.track
        : null
      : top.success
        ? top.data.toptracks.track
        : null;

  return tracks === null
    ? null
    : {
        name: null,
        songs: tracks.flatMap((one) =>
          one === null
            ? []
            : [
                {
                  title: one.name,
                  artist: one.artist.name,
                  album: null,
                  ...seconds(secondsOf(Number.parseFloat(String(one.duration ?? "")))),
                },
              ],
        ),
        skipped: tracks.filter((one) => one === null).length,
      };
};

export { readLastFmTracks };
