import type { Book } from '@ValenceContracts/schemas/Book';

type BookMatchSubject = {
  book: Book;
  seconds: number | null;
  files: string[];
  asin: string | null;
};

export type { BookMatchSubject };
