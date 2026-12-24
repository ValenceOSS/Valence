import type { Book } from '@ValenceContracts/schemas/Book';
import type { BookArrangement } from '@ValenceScreens/books/BookArrangement';

type BookLibraryProps = {
  libraryId: string;
  title: string;
  heading?: string;
  keeps?: 'read' | 'heard';
  arrangement: BookArrangement;
  onOpen: (book: Book) => void;
};

export type { BookLibraryProps };
