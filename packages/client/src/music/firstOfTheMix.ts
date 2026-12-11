import type { MixedTopSongs } from '@ValenceClient/music/mixTopSongs';

/**
 * The first few rows of an artist's mixed songs, counting the songs the library does not have
 * among them, for a page that shows only a few until asked for all.
 *
 * @param mixed - The artist's mixed songs.
 * @param rows - How many rows to keep.
 * @returns As many of them as fit in that many rows.
 */
const firstOfTheMix = (mixed: MixedTopSongs, rows: number): MixedTopSongs => {
  const missing = mixed.missing.filter((one, at) => one.before + at < rows);

  return {
    tracks: mixed.tracks.slice(0, Math.max(rows - missing.length, 0)),
    missing,
  };
};

export { firstOfTheMix };
