import { useQuery } from '@tanstack/react-query';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { genresToOffer } from '@ValenceClient/home/genresToOffer';
import { homeLibrariesOf } from '@ValenceClient/home/homeLibrariesOf';
import { useHomePreferences } from '@ValenceClient/home/useHomePreferences';
import { libraryQueries } from '@ValenceClient/query/libraryQueries';

/**
 * What the profile watching keeps off its home page, the libraries and genres it may keep off, and
 * a way to change it, asked for only where the server keeps it.
 *
 * @returns Whether the server keeps it, what it keeps off, or nothing where the server does not keep
 *   it or it is still being read, whether it could not be read, the home's libraries by name, every
 *   genre to choose from by name, and the change.
 */
const useHomePageChoices = () => {
  const isOffered = useServerHas('home.leavesOut') === true;
  const { preferences, isUnreadable, readAgain, change } = useHomePreferences(isOffered);
  const libraries = useQuery({ ...libraryQueries.all(), enabled: isOffered });
  const facets = useQuery({ ...libraryQueries.facets(), enabled: isOffered });

  return {
    isOffered,
    preferences: isOffered ? preferences : null,
    isUnreadable: isOffered && isUnreadable,
    readAgain,
    libraries: homeLibrariesOf(libraries.data ?? []),
    genres: genresToOffer(facets.data?.genres ?? [], preferences?.leftOutGenres ?? []),
    change,
  };
};

export { useHomePageChoices };
