import type { Book } from '@ValenceContracts/schemas/Book';
import type { BookArrangement } from '@ValenceScreens/books/BookArrangement';

type BookShelfProps = {
  onOpen: (book: Book) => void;
  onAddLibrary?: () => void;
  libraryId?: string | null;
  keeps?: 'read' | 'heard';
  arrangement: BookArrangement;
};

export type { BookShelfProps };
