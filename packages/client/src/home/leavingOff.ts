import { withOrWithout } from '@ValenceClient/home/withOrWithout';
import type {
  HomePreferences,
  HomePreferencesChange,
} from '@ValenceContracts/schemas/HomePreferences';

/**
 * The change that leaves a library or a genre off the home page, or puts it back, worked out from
 * what is kept off at the moment it is made.
 *
 * @param which - Whether it is a library, by its id, or a genre.
 * @param value - The library's id or the genre.
 * @param isOff - Whether it is left off; without it, it goes the other way from how it is.
 * @returns The change, given what is kept off.
 */
const leavingOff =
  (which: 'library' | 'genre', value: string, isOff?: boolean) =>
  (was: HomePreferences): HomePreferencesChange =>
    which === 'library'
      ? {
          leftOutLibraryIds: withOrWithout(
            was.leftOutLibraryIds,
            value,
            isOff ?? !was.leftOutLibraryIds.includes(value),
          ),
        }
      : {
          leftOutGenres: withOrWithout(
            was.leftOutGenres,
            value,
            isOff ?? !was.leftOutGenres.includes(value),
          ),
        };

export { leavingOff };
