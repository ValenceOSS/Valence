import type { AudiobookMatch } from '@ValenceContracts/schemas/AudiobookMatch';
import type { Book } from '@ValenceContracts/schemas/Book';

type ReviewOneProps = {
  book: Book;
  at: number;
  of: number;
  candidates: readonly AudiobookMatch[];
  filesSeconds: number | null;
  files: readonly string[];
  onPick: (match: AudiobookMatch) => void;
};

export type { ReviewOneProps };
