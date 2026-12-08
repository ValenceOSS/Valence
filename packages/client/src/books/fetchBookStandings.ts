import { readFromServer } from '@ValenceClient/query/readFromServer';
import { BookStandingListSchema } from '@ValenceContracts/schemas/BookStanding';
import type { BookStanding } from '@ValenceContracts/schemas/BookStanding';

/**
 * Reads where the watching profile has left its books: finished, put aside for later, or taken out
 * of the rows of what it is partway through.
 *
 * @returns The standings, the latest first.
 */
const fetchBookStandings = async (): Promise<BookStanding[]> =>
  (await readFromServer('/api/book-standings', BookStandingListSchema)).standings;

export { fetchBookStandings };
