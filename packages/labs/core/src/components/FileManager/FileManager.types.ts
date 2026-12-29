import type { ReactNode } from 'react';
import type { Crumb } from '@ValenceLabs/core/components/Breadcrumbs/Breadcrumbs.types';
import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';

type FileKind =
  | 'folder'
  | 'video'
  | 'audio'
  | 'image'
  | 'subtitle'
  | 'book'
  | 'text'
  | 'archive'
  | 'file';

type FileEntry = {
  id: string;
  name: string;
  kind: FileKind;
  size?: ReactNode | undefined;
  sizeBytes?: number | undefined;
  changed?: ReactNode | undefined;
  changedAt?: number | undefined;
  thumbnail?: string | undefined;
  note?: ReactNode | undefined;
  disabled?: boolean | undefined;
};

type FileManagerView = 'list' | 'grid' | 'columns';

type FileColumn = {
  id: string;
  header: string;
  size?: number | undefined;
  cell: (entry: FileEntry) => ReactNode;
  sortValue?: ((entry: FileEntry) => string | number) | undefined;
};

type FileLevel = {
  id: string;
  entries: readonly FileEntry[];
  loading?: boolean | undefined;
};

type FilePlace = {
  id: string;
  label: string;
  icon?: Glyph | undefined;
};

type FileSort = { by: string; descending: boolean };

type FileManagerLabels = {
  back: string;
  forward: string;
  up: string;
  search: string;
  searchHint?: string | undefined;
  views: string;
  list: string;
  grid: string;
  columns: string;
  inspector: string;
  places: string;
  name: string;
  size: string;
  changed: string;
  loading: string;
  empty: string;
  emptyDetail: string;
  dropToUpload: string;
  holds: string;
  items: (count: number) => string;
  actionsFor: (name: string) => string;
  selected: (count: number) => string;
  clear: string;
  actions: string;
  selectAll: (count: number) => string;
};

type FileManagerProps = {
  label: string;
  trail: readonly Crumb[];
  onNavigate: (id: string) => void;
  entries: readonly FileEntry[];
  loading?: boolean | undefined;
  error?: ReactNode | undefined;
  empty?: ReactNode | undefined;
  view?: FileManagerView | undefined;
  defaultView?: FileManagerView | undefined;
  onViewChange?: ((view: FileManagerView) => void) | undefined;
  views?: readonly FileManagerView[] | undefined;
  levels?: readonly FileLevel[] | undefined;
  columns?: readonly FileColumn[] | undefined;
  selected?: readonly string[] | undefined;
  onSelectedChange?: ((ids: string[]) => void) | undefined;
  multiple?: boolean | undefined;
  onOpen?: ((entry: FileEntry) => void) | undefined;
  menuOf?: ((entry: FileEntry) => ReactNode) | undefined;
  inspect?: ((chosen: readonly FileEntry[]) => ReactNode) | undefined;
  here?: FileEntry | undefined;
  onMove?: ((ids: string[], into: string) => void) | undefined;
  onDropFiles?: ((files: File[], into: string) => void) | undefined;
  hasInspector?: boolean | undefined;
  inspectorOpen?: boolean | undefined;
  defaultInspectorOpen?: boolean | undefined;
  onInspectorOpenChange?: ((open: boolean) => void) | undefined;
  search?: string | undefined;
  onSearchChange?: ((search: string) => void) | undefined;
  places?: readonly FilePlace[] | undefined;
  actions?: ReactNode | undefined;
  selectionActions?: ((chosen: readonly FileEntry[]) => ReactNode) | undefined;
  footer?: ReactNode | undefined;
  labels?: Partial<FileManagerLabels> | undefined;
  height?: 'fill' | 'auto' | undefined;
  className?: string | undefined;
};

export type {
  FileColumn,
  FileEntry,
  FileKind,
  FileLevel,
  FileManagerLabels,
  FileManagerProps,
  FileManagerView,
  FilePlace,
  FileSort,
};
