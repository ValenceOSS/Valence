import type { Book } from '@ValenceContracts/schemas/Book';

type BookSeriesPageProps = {
  libraryIds: readonly string[];
  name: string;
  onOpen: (book: Book) => void;
};

export type { BookSeriesPageProps };
