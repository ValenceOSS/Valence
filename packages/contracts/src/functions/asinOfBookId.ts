import { AUDIBLE_BOOK_ID_PREFIX } from '@ValenceContracts/constants/AUDIBLE_BOOK_ID_PREFIX';

/**
 * The Audible id a book is listed under where it came from Audible — `asin:B08G9PRS1K` — rather than
 * by its Open Library number.
 *
 * @param id - The id the book is listed under.
 * @returns The Audible id, or null where it is not one.
 */
const asinOfBookId = (id: string): string | null => {
  if (!id.startsWith(AUDIBLE_BOOK_ID_PREFIX)) {
    return null;
  }

  const asin = id.slice(AUDIBLE_BOOK_ID_PREFIX.length).trim().toUpperCase();

  return /^[A-Z0-9]{10}$/u.test(asin) ? asin : null;
};

export { asinOfBookId };
