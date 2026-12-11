import type { ArtistTopSong } from '@ValenceContracts/schemas/ArtistTopSongs';
import type { MusicTrack } from '@ValenceContracts/schemas/Music';

type MixedTopSongs = {
  tracks: MusicTrack[];
  missing: { before: number; song: ArtistTopSong }[];
};

/**
 * An artist's songs as their page lists them: their most played songs on Deezer, in Deezer's
 * order, each the library's copy where it has one and a song it does not have in its place where it
 * has none, or the library's own most played of theirs where the library has none of Deezer's.
 *
 * @param popular - The library's most played songs by the artist, most played first.
 * @param top - The artist's most played songs on Deezer, most played first.
 * @returns The songs that can be played, and those that cannot, each with how many playable songs
 *   come before it.
 */
const mixTopSongs = (
  popular: readonly MusicTrack[],
  top: readonly ArtistTopSong[],
): MixedTopSongs => {
  const tracks: MusicTrack[] = [];
  const missing: MixedTopSongs['missing'] = [];
  const taken = new Set<string>();

  for (const song of top) {
    if (song.track === null) {
      missing.push({ before: tracks.length, song });
    } else if (!taken.has(song.track.id)) {
      taken.add(song.track.id);
      tracks.push(song.track);
    }
  }

  return tracks.length === 0 ? { tracks: [...popular], missing } : { tracks, missing };
};

export type { MixedTopSongs };

export { mixTopSongs };
