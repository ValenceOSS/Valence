import type { LibraryKind } from '@ValenceContracts/schemas/Library';

/**
 * Whether a kind of library holds books, to be read or listened to, which Valence keeps, scans and
 * shelves the same way whichever it is.
 *
 * @param kind - The kind of library.
 * @returns Whether it holds books or audiobooks.
 */
const isBookKind = (kind: LibraryKind | null | undefined): boolean =>
  kind === 'books' || kind === 'audiobooks';

export { isBookKind };
