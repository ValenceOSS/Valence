import { bookFormatsHeldBy } from '@ValenceContracts/functions/bookFormatsHeldBy';
import type { LibraryKind } from '@ValenceContracts/schemas/Library';
import type { BookFormat } from '@ValenceContracts/schemas/MediaRequest';

/**
 * The formats of a book to fetch into a library: those asked for that it holds, or, where it holds
 * none of them, what it does hold — so an ebook asked for on a server whose only book library is
 * for audiobooks, as an app that only asks for ebooks does, fetches the audiobook rather than
 * nothing.
 *
 * @param asked - The formats asked for.
 * @param libraryKind - The kind of library it goes into.
 * @returns The formats, in the order they are offered.
 */
const bookFormatsFor = (asked: readonly BookFormat[], libraryKind: LibraryKind): BookFormat[] => {
  const held = bookFormatsHeldBy(libraryKind);
  const both = held.filter((format) => asked.includes(format));

  return both.length > 0 ? both : held;
};

export { bookFormatsFor };
