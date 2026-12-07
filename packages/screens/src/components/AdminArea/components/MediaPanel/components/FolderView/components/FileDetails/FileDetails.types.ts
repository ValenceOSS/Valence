import type { LibraryKind } from '@ValenceContracts/schemas/Library';
import type { LibraryEntry } from '@ValenceContracts/schemas/LibraryFiles';

type FileDetailsProps = {
  kind: LibraryKind | null;
  where: { name: string; path: string | null; holds: number } | null;
  selected: readonly LibraryEntry[];
  shownPath: (path: string) => string;
  onClear: () => void;
  onOpenTitle?: (titleId: string) => void;
};

export type { FileDetailsProps };
