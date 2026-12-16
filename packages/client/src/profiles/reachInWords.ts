import { describeCeiling } from '@ValenceContracts/schemas/LibraryAccess';
import { isAgeRated } from '@ValenceClient/profiles/isAgeRated';
import type { LibraryKind } from '@ValenceContracts/schemas/Library';
import type { LibraryReach } from '@ValenceContracts/schemas/LibraryAccess';
import { say } from '@ValenceI18n/say';

/**
 * How far a profile may watch in a library, in a few words, as a library's menu or row says it.
 *
 * @param shelf - The library, as it stands, and what it holds where that is known.
 * @returns No access, its age limit, or its limit with unrated titles let through; for a library
 *   with no ratings to limit by, only whether it is let in.
 */
const reachInWords = (shelf: LibraryReach & { kind?: LibraryKind | undefined }): string =>
  !shelf.mayView
    ? say('screens.libraryReachList.noAccess')
    : !isAgeRated(shelf.kind) && shelf.maximumAge === null
      ? say('common.allowed')
      : shelf.maximumAge !== null && shelf.allowsUnrated
        ? say('screens.libraryReachList.ceilingAndUnrated', {
            ceiling: describeCeiling(shelf.maximumAge),
          })
        : describeCeiling(shelf.maximumAge);

export { reachInWords };
