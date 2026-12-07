import { bookFormatsHeldBy } from '@ValenceContracts/functions/bookFormatsHeldBy';
import type { LibraryKind } from '@ValenceContracts/schemas/Library';
import type { BookFormat } from '@ValenceContracts/schemas/MediaRequest';

/**
 * Orders the kinds of library a request could be filed into, the best first: the one holding most
 * of the formats of a book asked for, then the one holding fewest that were not asked for, so an
 * audiobook goes to an audiobooks library before the books, and then the order the kinds are
 * preferred in, so anime goes to an anime library before the shows or films.
 *
 * @param kinds - The kinds that could take it, the preferred first.
 * @param bookFormats - The formats of a book asked for, where it is a book.
 * @returns How two kinds of library compare, the better one first.
 */
const libraryOrderFor =
  (kinds: readonly LibraryKind[], bookFormats: readonly BookFormat[]) =>
  (left: LibraryKind, right: LibraryKind): number => {
    const held = (kind: LibraryKind) =>
      bookFormatsHeldBy(kind).filter((format) => bookFormats.includes(format)).length;
    const unasked = (kind: LibraryKind) =>
      bookFormatsHeldBy(kind).filter((format) => !bookFormats.includes(format)).length;

    return (
      held(right) - held(left) ||
      unasked(left) - unasked(right) ||
      kinds.indexOf(left) - kinds.indexOf(right)
    );
  };

export { libraryOrderFor };
