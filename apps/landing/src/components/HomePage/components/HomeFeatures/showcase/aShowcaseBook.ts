import type { Book } from '@ValenceContracts/schemas/Book';
import { SHOWCASE_BOOK_LIBRARY } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/SHOWCASE_BOOK_LIBRARY';

/**
 * A book in the landing's still library, to read and to hear, its cover served from the landing
 * under the address the app reads covers from.
 *
 * @param serial - Which book it is, to keep each id apart.
 * @param title - What it is called.
 * @param author - Who wrote it.
 * @param year - When it came out.
 * @param genre - What kind of book it is.
 * @returns The book.
 */
const aShowcaseBook = (
  serial: number,
  title: string,
  author: string,
  year: number,
  genre: string,
): Book => ({
  id: `00000000-0000-4000-8000-0000000003${serial.toString().padStart(2, '0')}`,
  libraryId: SHOWCASE_BOOK_LIBRARY.id,
  title,
  layout: 'reflow',
  direction: 'leftToRight',
  year,
  overview: null,
  genres: [genre],
  authors: [author],
  rating: null,
  hasCover: true,
  chapterCount: 24,
  hasText: true,
  hasAudio: true,
  addedAt: `2026-12-${(20 - serial).toString().padStart(2, '0')}T00:00:00.000Z`,
  updatedAt: '2026-12-14T00:00:00.000Z',
});

export { aShowcaseBook };
