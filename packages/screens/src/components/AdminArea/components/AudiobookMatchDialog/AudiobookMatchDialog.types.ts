import type { AudiobookSource } from '@ValenceContracts/schemas/AudiobookMatch';
import type { Book } from '@ValenceContracts/schemas/Book';

type AudiobookMatchDialogProps = {
  book: Book | null;
  onClose: () => void;
  onMatched: () => void;
  startsIn?: AudiobookSource | 'all';
};

export type { AudiobookMatchDialogProps };
