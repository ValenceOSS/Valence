import type { BookStatus } from '@ValenceClient/books/bookStatusOf';
import type { BookSort } from '@ValenceScreens/books/BOOK_SORTS';
import type { MediaGridSize } from '@ValenceScreens/components/MediaGrid/MediaGrid.types';

type BookArrangement = {
  sort: BookSort;
  chosen: ReadonlySet<string>;
  status: BookStatus | null;
  size: MediaGridSize;
};

export type { BookArrangement };
