/**
 * A song's length as a list's song carries it: there where it is known, left out where it is not.
 *
 * @param length - Its length in seconds, where known.
 * @returns What to spread into the song.
 */
const seconds = (length: number | undefined): { seconds?: number } =>
  length === undefined ? {} : { seconds: length };

export { seconds };
