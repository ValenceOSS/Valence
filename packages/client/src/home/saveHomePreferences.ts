import { changeOnServer } from '@ValenceClient/query/changeOnServer';
import { HomePreferencesSchema } from '@ValenceContracts/schemas/HomePreferences';
import type {
  HomePreferences,
  HomePreferencesChange,
} from '@ValenceContracts/schemas/HomePreferences';

/**
 * Changes what this profile keeps off its home page, leaving a list it does not name as it was.
 *
 * @param change - What to change.
 * @returns Everything it keeps off now, or nothing where the change could not be kept.
 */
const saveHomePreferences = (change: HomePreferencesChange): Promise<HomePreferences | null> =>
  changeOnServer(
    '/api/home-preferences',
    {
      method: 'PATCH',
      json: {
        ...(change.leftOutLibraryIds === undefined
          ? {}
          : { leftOutLibraryIds: change.leftOutLibraryIds }),
        ...(change.leftOutGenres === undefined ? {} : { leftOutGenres: change.leftOutGenres }),
      },
    },
    '',
  )
    .then((answer) => {
      const read = HomePreferencesSchema.safeParse(answer);

      return read.success ? read.data : null;
    })
    .catch(() => null);

export { saveHomePreferences };
