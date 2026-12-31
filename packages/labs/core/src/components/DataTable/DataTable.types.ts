import type { ColumnDef, RowData } from "@tanstack/react-table";
import type { ComponentProps, PointerEvent, ReactNode } from "react";
import type { dataTableFeatures } from "@ValenceLabs/core/components/DataTable/dataTableFeatures";

type DataTableColumnMeta = {
  filterOptions?: readonly { id: string; label: string }[];
  filterLabel?: string | undefined;
  fills?: boolean | undefined;
  end?: boolean | undefined;
  center?: boolean | undefined;
  lineBefore?: boolean | undefined;
  hidesOnPhones?: boolean | undefined;
  name?: string | undefined;
};

type DataTableSorting = { id: string; descending: boolean };

type DataTableColumn<Row extends RowData> = ColumnDef<typeof dataTableFeatures, Row>;

type DataTableRowProps = Omit<ComponentProps<"tr">, "children" | "className" | "style"> & {
  selected?: boolean | undefined;
  "data-entry"?: string | undefined;
  "data-drop"?: "" | undefined;
};

type DataTableProps<Row extends RowData> = {
  label: string;
  columns: DataTableColumn<Row>[];
  rows: Row[];
  getRowId?: ((row: Row) => string) | undefined;
  getRowName?: ((row: Row) => string) | undefined;
  totalRows?: number | undefined;
  hasMoreRows?: boolean | undefined;
  onReachEnd?: (() => void) | undefined;
  loadingMore?: boolean | undefined;
  empty?: ReactNode | undefined;
  onChooseRow?: ((row: Row) => void) | undefined;
  rowProps?: ((row: Row) => DataTableRowProps) | undefined;
  expandsOnChoose?: boolean | undefined;
  getSubRows?: (row: Row) => Row[] | undefined;
  canOpen?: ((row: Row) => boolean) | undefined;
  openAtFirst?: boolean | undefined;
  onReorder?: ((ids: string[]) => void) | undefined;
  toolbar?: ReactNode | undefined;
  search?: boolean | undefined;
  searchLabel?: string | undefined;
  columnsMenu?: boolean | undefined;
  resizable?: boolean | undefined;
  pinned?: { start?: string[] | undefined; end?: string[] | undefined };
  selectable?: boolean | undefined;
  selectionActions?: ((rows: Row[]) => ReactNode) | undefined;
  pageSize?: number | undefined;
  page?: number | undefined;
  onPageChange?: ((page: number) => void) | undefined;
  growsOnScroll?: boolean | undefined;
  virtual?: boolean | undefined;
  height?: "auto" | "compact" | "short" | "fill" | undefined;
  sorting?: DataTableSorting | null | undefined;
  onSortingChange?: (sorting: DataTableSorting | null) => void;
  sortsHeldRows?: boolean | undefined;
  look?: "framed" | "flush" | undefined;
  widths?: "set" | "fit" | undefined;
  className?: string | undefined;
};

type SelectionBarProps = {
  count: number;
  total?: number | undefined;
  onSelectAll?: (() => void) | undefined;
  selectingAll?: boolean | undefined;
  children?: ReactNode | undefined;
  onClear: () => void;
  countLabel?: string | undefined;
  selectAllLabel?: string | undefined;
  clearLabel?: string | undefined;
  className?: string | undefined;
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

export type {
  DataTableColumn,
  DataTableColumnMeta,
  DataTableProps,
  DataTableRowProps,
  DataTableSorting,
  ReorderGripProps,
  RowOpenerProps,
  SelectionBarProps,
};
