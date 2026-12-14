import { isAHomeSection } from '@ValenceContracts/functions/isAHomeSection';
import { withOrWithout } from '@ValenceClient/home/withOrWithout';
import type {
  HomePreferences,
  HomePreferencesChange,
} from '@ValenceContracts/schemas/HomePreferences';

/**
 * The change that leaves a library, a genre or a section off the home page, or puts it back, worked
 * out from what is kept off at the moment it is made.
 *
 * @param which - Whether it is a library, by its id, a genre, or a section, such as music.
 * @param value - The library's id, the genre or the section.
 * @param isOff - Whether it is left off; without it, it goes the other way from how it is.
 * @returns The change, given what is kept off.
 */
const leavingOff =
  (which: 'library' | 'genre' | 'section', value: string, isOff?: boolean) =>
  (was: HomePreferences): HomePreferencesChange => {
    const turned = (list: readonly string[]) =>
      withOrWithout(list, value, isOff ?? !list.includes(value));

    switch (which) {
      case 'library':
        return { leftOutLibraryIds: turned(was.leftOutLibraryIds) };
      case 'genre':
        return { leftOutGenres: turned(was.leftOutGenres) };
      case 'section':
        return { leftOutSections: turned(was.leftOutSections).filter(isAHomeSection) };
    }
  };

export { leavingOff };
