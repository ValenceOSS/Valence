import type { BookStanding } from '@ValenceContracts/schemas/BookStanding';

type BookStatus = 'notStarted' | 'inProgress' | 'finished' | 'didNotFinish';

/**
 * Where a profile stands with a book: finished where it said so or got to the end, did not finish
 * where it put the book aside, partway through where it has a place in it, and otherwise not
 * started. Taking a book out of the continue row leaves it in progress.
 *
 * @param standing - Where the profile left the book, if anywhere.
 * @param place - Where it has got to in the book, if anywhere.
 * @returns The book's status.
 */
const bookStatusOf = (
  standing: Pick<BookStanding, 'status'> | undefined,
  place: { isFinished: boolean } | undefined,
): BookStatus => {
  if (standing?.status === 'finished' || place?.isFinished === true) {
    return 'finished';
  }

  if (standing?.status === 'paused') {
    return 'didNotFinish';
  }

  return place === undefined && standing === undefined ? 'notStarted' : 'inProgress';
};

export type { BookStatus };

export { bookStatusOf };
