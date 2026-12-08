import type { Book } from '@ValenceContracts/schemas/Book';

type BookLibraryProps = {
  libraryId: string;
  title: string;
  heading?: string;
  keeps?: 'read' | 'heard';
  onOpen: (book: Book) => void;
};

export type { BookLibraryProps };
