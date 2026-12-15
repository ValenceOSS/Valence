import type { CatalogueTitle } from '@ValenceContracts/schemas/CatalogueTitle';

/**
 * A book for the landing's still shelf, already in the household's library, with its Open Library
 * cover.
 *
 * @param isbn - Its ISBN, which names its cover.
 * @param title - What it is called.
 * @param author - Who wrote it.
 * @param year - When it came out.
 * @returns The book.
 */
const showcaseBook = (
  isbn: string,
  title: string,
  author: string,
  year: number,
): CatalogueTitle => ({
  kind: 'book',
  id: isbn,
  title,
  subtitle: author,
  year,
  overview: null,
  posterUrl: `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg`,
  standing: { status: 'linked', mediaId: null, requestId: null, requestState: null },
});

export { showcaseBook };
