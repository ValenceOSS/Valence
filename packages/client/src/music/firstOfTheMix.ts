type Mixed<Track, Missing extends { before: number }> = {
  tracks: readonly Track[];
  missing: readonly Missing[];
};

/**
 * The first few rows of a list of songs, counting the songs the library does not have among them,
 * for a page that shows only a few until asked for all.
 *
 * @param mixed - The songs that can be played, and those that cannot.
 * @param rows - How many rows to keep.
 * @returns As many of them as fit in that many rows.
 */
const firstOfTheMix = <Track, Missing extends { before: number }>(
  mixed: Mixed<Track, Missing>,
  rows: number,
): { tracks: Track[]; missing: Missing[] } => {
  const missing = mixed.missing.filter((one, at) => one.before + at < rows);

  return {
    tracks: mixed.tracks.slice(0, Math.max(rows - missing.length, 0)),
    missing,
  };
};

export { firstOfTheMix };
