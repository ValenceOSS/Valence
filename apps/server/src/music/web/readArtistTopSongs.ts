import { z } from 'zod';
import { nameKey } from '@ValenceServer/music/nameKey';
import { findAppleArtist } from './findAppleArtist';
import { previewAddressOf } from './previewAddressOf';
import { appleArtworkAt } from './appleArtworkAt';
import type { MusicWeb } from './createMusicWeb';

const SONGS_ASKED = 25;

const SONGS_KEPT = 10;

const COVER_EDGE = 1200;

const SongsSchema = z.object({
  results: z
    .array(
      z.object({
        wrapperType: z.string().catch(''),
        kind: z.string().catch(''),
        trackName: z.string().catch(''),
        collectionName: z.string().nullable().catch(null),
        trackTimeMillis: z.number().nonnegative().nullable().catch(null),
        previewUrl: z.string().nullable().catch(null),
        artworkUrl100: z.string().nullable().catch(null),
      }),
    )
    .catch([]),
});

type TopSong = {
  title: string;
  album: string | null;
  albumType: 'single' | 'ep' | null;
  seconds: number | null;
  previewUrl: string | null;
  appleCoverUrl: string | null;
};

const MARKED = / - (Single|EP)$/u;

/**
 * An artist's most played songs on Apple Music, most played first, each named once however many
 * records carry it, with the record it is from and whether that is a single or an EP, how long it
 * lasts, where its short preview plays from through this server, and its cover at Apple. The artist is found by the Apple id Apple's own lists gave, where there
 * is one, and by their name otherwise.
 *
 * @param web - The way out to the web.
 * @param artist - The artist's name.
 * @param appleArtistId - Their Apple id, where Apple has already said it.
 * @returns Their songs, or none where Apple does not know them.
 */
const readArtistTopSongs = async (
  web: MusicWeb,
  artist: string,
  appleArtistId: string | null,
): Promise<TopSong[]> => {
  const artistId = appleArtistId ?? (await findAppleArtist(web, artist))?.id.toString();

  if (artistId === undefined) {
    return [];
  }

  const read = SongsSchema.safeParse(
    await web.json(
      `https://itunes.apple.com/lookup?id=${encodeURIComponent(artistId)}&entity=song&limit=${SONGS_ASKED.toString()}`,
    ),
  );
  const songs = (read.success ? read.data.results : []).filter(
    (one) => one.wrapperType === 'track' && one.kind === 'song' && one.trackName !== '',
  );

  return songs
    .filter(
      (one, at) =>
        songs.findIndex((other) => nameKey(other.trackName) === nameKey(one.trackName)) === at,
    )
    .slice(0, SONGS_KEPT)
    .map((one) => {
      const mark = one.collectionName === null ? null : MARKED.exec(one.collectionName);

      return {
        title: one.trackName,
        album: one.collectionName?.replace(MARKED, '') ?? null,
        albumType: mark === null ? null : mark[1] === 'EP' ? 'ep' : 'single',
        seconds: one.trackTimeMillis === null ? null : Math.round(one.trackTimeMillis / 1000),
        previewUrl: previewAddressOf(one.previewUrl),
        appleCoverUrl:
          one.artworkUrl100 === null ? null : appleArtworkAt(one.artworkUrl100, COVER_EDGE),
      };
    });
};

export type { TopSong };

export { readArtistTopSongs };
