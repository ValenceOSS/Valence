import type { HomePreferences } from '@ValenceContracts/schemas/HomePreferences';
import type { MediaSummary } from '@ValenceContracts/schemas/Library';

/**
 * Whether a title belongs on a profile's home page: not from a library it left off, and without a
 * genre it left off.
 *
 * @param title - The title, by its library and genres.
 * @param homeLeavesOut - What the profile keeps off its home page, or nothing where it keeps nothing off.
 * @returns Whether to show it.
 */
const isKeptOnHome = (
  title: Pick<MediaSummary, 'libraryId' | 'genres'>,
  homeLeavesOut: HomePreferences | undefined,
): boolean =>
  homeLeavesOut === undefined ||
  (!homeLeavesOut.leftOutLibraryIds.includes(title.libraryId) &&
    !(title.genres ?? []).some((genre) => homeLeavesOut.leftOutGenres.includes(genre)));

export { isKeptOnHome };
