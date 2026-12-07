import type { Book } from '@ValenceContracts/schemas/Book';

type BookMatchSubject = {
  book: Book;
  seconds: number | null;
  asin: string | null;
};

export type { BookMatchSubject };
