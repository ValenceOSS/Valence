import type { View } from 'react-native';
import type { Book } from '@ValenceContracts/schemas/Book';
import type { BookSeries } from '@ValenceClient/books/gatherSeries';

type BooksProps = {
  libraryIds: readonly string[];
  onOpen: (book: Book) => void;
  onOpenSeries: (series: BookSeries) => void;
  onFeature: (path: string | null) => void;
  upTo: View | null;
};

export type { BooksProps };
