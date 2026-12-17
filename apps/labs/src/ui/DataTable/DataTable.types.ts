import type { ColumnDef, RowData } from '@tanstack/react-table';
import type { PointerEvent, ReactNode } from 'react';
import type { dataTableFeatures } from './dataTableFeatures';

type DataTableColumnMeta = {
  filterOptions?: readonly { id: string; label: string }[];
  filterLabel?: string;
  fills?: boolean;
  end?: boolean;
  center?: boolean;
  lineBefore?: boolean;
  hidesOnPhones?: boolean;
  name?: string;
};

type DataTableSorting = { id: string; descending: boolean };

type DataTableColumn<Row extends RowData> = ColumnDef<typeof dataTableFeatures, Row>;

type DataTableProps<Row extends RowData> = {
  label: string;
  columns: DataTableColumn<Row>[];
  rows: Row[];
  getRowId?: (row: Row) => string;
  getRowName?: (row: Row) => string;
  totalRows?: number;
  hasMoreRows?: boolean;
  onReachEnd?: () => void;
  loadingMore?: boolean;
  empty?: ReactNode;
  onChooseRow?: (row: Row) => void;
  expandsOnChoose?: boolean;
  getSubRows?: (row: Row) => Row[] | undefined;
  openAtFirst?: boolean;
  onReorder?: (ids: string[]) => void;
  toolbar?: ReactNode;
  search?: boolean;
  searchLabel?: string;
  columnsMenu?: boolean;
  resizable?: boolean;
  pinned?: { start?: string[]; end?: string[] };
  selectable?: boolean;
  selectionActions?: (rows: Row[]) => ReactNode;
  pageSize?: number;
  page?: number;
  onPageChange?: (page: number) => void;
  growsOnScroll?: boolean;
  virtual?: boolean;
  height?: 'auto' | 'compact' | 'short' | 'fill';
  sorting?: DataTableSorting | null;
  onSortingChange?: (sorting: DataTableSorting | null) => void;
  look?: 'framed' | 'flush';
  widths?: 'set' | 'fit';
  className?: string;
};

type SelectionBarProps = {
  count: number;
  total?: number;
  onSelectAll?: () => void;
  selectingAll?: boolean;
  children?: ReactNode;
  onClear: () => void;
  className?: string;
};

type ReorderGripProps = {
  label: string;
  onMove: (by: -1 | 1) => boolean;
  onGrab: (event: PointerEvent<HTMLButtonElement>) => void;
};

type RowOpenerProps = {
  open: boolean;
  label: string;
  onToggle: () => void;
};

export type { DataTableColumn, DataTableColumnMeta, DataTableProps, DataTableSorting, ReorderGripProps, RowOpenerProps, SelectionBarProps };
