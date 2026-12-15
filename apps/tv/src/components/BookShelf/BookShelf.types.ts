import type { Book } from '@ValenceContracts/schemas/Book';
import type { BookSeries } from '@ValenceClient/books/gatherSeries';

type BookOnAShelf = {
  book: Book;
  fraction?: number;
  detail?: string;
};

type SeriesOnAShelf = {
  series: BookSeries;
};

type BookShelfProps = {
  title: string;
  books: readonly (BookOnAShelf | SeriesOnAShelf)[];
  onOpen: (book: Book) => void;
  onOpenSeries?: (series: BookSeries) => void;
  onFocus?: (book: Book) => void;
};

export type { BookOnAShelf, BookShelfProps, SeriesOnAShelf };
