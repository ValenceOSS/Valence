import { placeInSeries } from '@ValenceClient/books/placeInSeries';
import type { Book } from '@ValenceContracts/schemas/Book';

/**
 * What a control standing for a book says out loud, followed by the book's place in its series
 * where it has one, for a cover whose corner shows the place where a reader would not reach it.
 *
 * @param spoken - What the control says on its own.
 * @param book - The book it stands for.
 * @returns The words to say.
 */
const spokenWithPlace = (spoken: string, book: Book): string => {
  const place = placeInSeries(book);

  return place === null ? spoken : [spoken, place.label].join(', ');
};

export { spokenWithPlace };
