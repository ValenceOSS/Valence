import type { LibraryKind } from '@ValenceContracts/schemas/Library';

type TheHiddenProps = {
  onOpen: (kind: LibraryKind) => void;
};

export type { TheHiddenProps };
