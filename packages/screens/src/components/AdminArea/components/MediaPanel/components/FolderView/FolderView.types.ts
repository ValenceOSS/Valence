import type { ReactNode } from 'react';
import type { MenuChoice } from '@ValenceScreens/components/GroupedMenu/GroupedMenu.types';
import type { LibraryEntry } from '@ValenceContracts/schemas/LibraryFiles';
import type { Library } from '@ValenceContracts/schemas/Library';

type FolderColumn = {
  id: string;
  header: string;
  size?: number | undefined;
  cell: (entry: LibraryEntry) => ReactNode;
};

type FolderViewProps = {
  libraries: readonly Library[];
  mayDelete: boolean;
  openAt?: string | null;
  onChanged: () => void;
  onScan: (libraryId: string) => void;
  onOpen?: (path: string | null) => void;
  onOpenTitle?: (titleId: string) => void;
  root?: string | null;
  search?: string;
  keeps?: (entry: LibraryEntry) => boolean;
  columns?: readonly FolderColumn[];
  actionsOf?: (entry: LibraryEntry) => MenuChoice[][];
  hidesTitles?: boolean;
};

export type { FolderColumn, FolderViewProps };
