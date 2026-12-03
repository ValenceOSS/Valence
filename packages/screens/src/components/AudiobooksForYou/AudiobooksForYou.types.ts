import type { Book } from '@ValenceContracts/schemas/Book';

type AudiobooksForYouProps = {
  onOpen: (book: Book) => void;
};

export type { AudiobooksForYouProps };
