import type { Book } from '@ValenceContracts/schemas/Book';

type AudiobookAutoMatchDialogProps = {
  books: readonly Book[] | null;
  onClose: () => void;
  onMatched: () => void;
};

export type { AudiobookAutoMatchDialogProps };
