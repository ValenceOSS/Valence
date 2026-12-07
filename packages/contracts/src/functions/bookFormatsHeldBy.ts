import type { LibraryKind } from '@ValenceContracts/schemas/Library';
import { BOOK_FORMATS } from '@ValenceContracts/schemas/MediaRequest';
import type { BookFormat } from '@ValenceContracts/schemas/MediaRequest';

/**
 * The formats of a book a kind of library holds: an ebook and an audiobook among the books, only
 * an audiobook in an audiobooks library, and neither anywhere else.
 *
 * @param kind - The kind of library.
 * @returns The formats, in the order they are offered.
 */
const bookFormatsHeldBy = (kind: LibraryKind): BookFormat[] =>
  kind === 'books' ? [...BOOK_FORMATS] : kind === 'audiobooks' ? ['audiobook'] : [];

export { bookFormatsHeldBy };
