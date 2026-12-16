import { AGE_CHOICES } from '@ValenceClient/profiles/AGE_CHOICES';
import { isAgeRated } from '@ValenceClient/profiles/isAgeRated';
import { AGE_RATED_LIBRARY_KINDS } from '@ValenceContracts/constants/AGE_RATED_LIBRARY_KINDS';
import { KIDS_HIGHEST_AGE } from '@ValenceContracts/constants/KIDS_HIGHEST_AGE';
import type { ProfileLibrary } from '@ValenceContracts/schemas/ProfileLibraries';
import { say } from '@ValenceI18n/say';

/**
 * The ages a profile may be held to in a library: only those at or below the account's own, since a
 * profile can only be narrowed, and for a child profile in a library of films or shows, none above a
 * child's and never no limit at all. A library of music, books or audiobooks has no ratings to
 * limit by, so it is only let in, all of it.
 *
 * @param shelf - The library, as the profile and its account stand in it.
 * @param isKids - Whether the profile is a child's.
 * @returns The choices.
 */
const agesFor = (shelf: ProfileLibrary, isKids: boolean) => {
  if (!isAgeRated(shelf.kind)) {
    return [
      {
        id: 'none',
        label: say('common.allowed'),
        detail: say('screens.adminArea.ageChoices.anythingInThisLibrary'),
      },
    ];
  }

  const isCapped =
    isKids && shelf.kind !== undefined && AGE_RATED_LIBRARY_KINDS.includes(shelf.kind);
  const highest = [shelf.accountMaximumAge, isCapped ? KIDS_HIGHEST_AGE : null].filter(
    (age) => age !== null,
  );

  return AGE_CHOICES.filter((choice) =>
    choice.id === 'none'
      ? !isCapped
      : highest.every((age) => Number.parseInt(choice.id, 10) <= age),
  );
};

export { agesFor };
