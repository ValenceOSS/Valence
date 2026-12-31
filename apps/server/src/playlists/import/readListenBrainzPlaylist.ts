import { z } from "zod";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";
import type { ImportedList } from "@ValenceServer/playlists/import/ImportedSong";
import { secondsOf } from "@ValenceServer/playlists/import/secondsOf";
import { seconds } from "@ValenceServer/playlists/import/seconds";

const PlaylistSchema = z.object({
  playlist: z.object({
    title: z.string().catch(""),
    track: z
      .array(
        z
          .object({
            title: z.string(),
            creator: z.string(),
            album: z.string().optional(),
            duration: z.number().nullable().optional().catch(undefined),
          })
          .nullable()
          .catch(null),
      )
      .catch([]),
  }),
});

/**
 * Reads the songs of one public ListenBrainz playlist.
 *
 * @param web - The way out to the web.
 * @param playlistId - The playlist's MusicBrainz id.
 * @returns The list, or null where it could not be read.
 */
const readListenBrainzPlaylist = async (
  web: MusicWeb,
  playlistId: string,
): Promise<ImportedList | null> => {
  const read = PlaylistSchema.safeParse(
    await web.json(`https://api.listenbrainz.org/1/playlist/${encodeURIComponent(playlistId)}`),
  );

  if (!read.success) {
    return null;
  }

  const { title, track } = read.data.playlist;

  return {
    name: title === "" ? null : title,
    songs: track.flatMap((one) =>
      one === null
        ? []
        : [
            {
              title: one.title,
              artist: one.creator,
              album: one.album ?? null,
              ...seconds(secondsOf(one.duration, 1000)),
            },
          ],
    ),
    skipped: track.filter((one) => one === null).length,
  };
};

export { readListenBrainzPlaylist };
