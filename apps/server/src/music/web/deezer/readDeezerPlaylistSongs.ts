/* oxlint-disable valence/no-hard-coded-strings -- the name Deezer's editors go by, matched against what it sends */
import { z } from 'zod';
import { DeezerTrackSchema } from '@ValenceServer/music/web/deezer/DeezerTrackSchema';
import { songOfDeezerTrack } from '@ValenceServer/music/web/deezer/songOfDeezerTrack';
import type { DeezerSong } from '@ValenceServer/music/web/deezer/DeezerSong';
import type { MusicWeb } from '@ValenceServer/music/web/createMusicWeb';

const ENOUGH_TRACKS = 20;

const LOOKED_THROUGH = 25;

const EDITORS = 'deezer';

const FoundSchema = z.object({
  data: z
    .array(
      z
        .object({
          id: z.number(),
          nb_tracks: z.number().catch(0),
          user: z.object({ name: z.string() }).nullable().catch(null),
        })
        .nullable()
        .catch(null),
    )
    .catch([]),
});

const TracksSchema = z.object({
  data: z.array(DeezerTrackSchema.nullable().catch(null)).catch([]),
});

/**
 * Reads the songs of a playlist Deezer finds for a few words — a mood, or an era — preferring one
 * made by Deezer's own editors over one somebody made for themselves, and taking only a playlist
 * long enough to make a mix of. It needs no key.
 *
 * @param web - The way out to the web.
 * @param words - What the playlist is about, as somebody would search for it.
 * @param limit - How many songs to read.
 * @returns Its songs, in the playlist's order, or none where no playlist was found.
 */
const readDeezerPlaylistSongs = async (
  web: MusicWeb,
  words: string,
  limit: number,
): Promise<DeezerSong[]> => {
  const found = FoundSchema.safeParse(
    await web.json(
      `https://api.deezer.com/search/playlist?q=${encodeURIComponent(words)}&limit=${LOOKED_THROUGH.toString()}&order=RANKING`,
    ),
  );
  const long = found.success
    ? found.data.data.flatMap((one) =>
        one !== null && one.nb_tracks >= ENOUGH_TRACKS ? [one] : [],
      )
    : [];
  const playlist =
    long.find((one) => one.user?.name.toLowerCase().includes(EDITORS) === true) ?? long[0];

  if (playlist === undefined) {
    return [];
  }

  const read = TracksSchema.safeParse(
    await web.json(
      `https://api.deezer.com/playlist/${playlist.id.toString()}/tracks?limit=${limit.toString()}`,
    ),
  );

  return read.success
    ? read.data.data.flatMap((track) => (track === null ? [] : [songOfDeezerTrack(track)]))
    : [];
};

export { readDeezerPlaylistSongs };
