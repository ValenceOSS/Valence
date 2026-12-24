import type { BookStatus } from '@ValenceClient/books/bookStatusOf';

const BOOK_STATUSES: readonly BookStatus[] = [
  'notStarted',
  'inProgress',
  'finished',
  'didNotFinish',
];

export { BOOK_STATUSES };
