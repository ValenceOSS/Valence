import type { Book } from '@ValenceContracts/schemas/Book';
import type { BookArrangement } from '@ValenceScreens/books/BookArrangement';

type BookArrangeBarProps = {
  name: string;
  books: readonly Book[];
  keeps: 'read' | 'heard';
  arrangement: BookArrangement;
  onArrange: (next: BookArrangement) => void;
};

export type { BookArrangeBarProps };
