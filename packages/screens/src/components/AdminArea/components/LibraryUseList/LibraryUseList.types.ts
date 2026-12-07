import type { Library } from '@ValenceContracts/schemas/Library';

type LibraryUseListProps = {
  libraries: readonly Library[];
  chosen: readonly string[];
  onChange: (chosen: string[]) => void;
};

export type { LibraryUseListProps };
