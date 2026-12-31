import { ArrowDown, ArrowUp, ChevronsUpDown, Columns2, Filter, Search } from "@keyline-icons/react";
import { filterFn_equalsString, filterFn_includesString, useTable } from "@tanstack/react-table";
import type {
  Updater,
  Column,
  ColumnFiltersState,
  ExpandedState,
  RowData,
  RowSelectionState,
  SortingState,
} from "@tanstack/react-table";
import { useVirtualizer } from "@tanstack/react-virtual";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from "react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { ButtonContainer } from "@ValenceLabs/core/components/ButtonContainer/ButtonContainer";
import { ButtonMenu } from "@ValenceLabs/core/components/ButtonMenu/ButtonMenu";
import { ButtonSplit } from "@ValenceLabs/core/components/ButtonSplit/ButtonSplit";
import { Checkbox } from "@ValenceLabs/core/components/Checkbox/Checkbox";
import { DropdownCheckboxItem } from "@ValenceLabs/core/components/DropdownCheckboxItem/DropdownCheckboxItem";
import { DropdownGroup } from "@ValenceLabs/core/components/DropdownGroup/DropdownGroup";
import { DropdownRadioGroup } from "@ValenceLabs/core/components/DropdownRadioGroup/DropdownRadioGroup";
import { DropdownRadioItem } from "@ValenceLabs/core/components/DropdownRadioItem/DropdownRadioItem";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { Pagination } from "@ValenceLabs/core/components/Pagination/Pagination";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import type {
  DataTableColumn,
  DataTableProps,
} from "@ValenceLabs/core/components/DataTable/DataTable.types";
import { dataTableFeatures } from "@ValenceLabs/core/components/DataTable/dataTableFeatures";
import { drawnCell } from "@ValenceLabs/core/components/DataTable/drawnCell";
import { ReorderGrip } from "@ValenceLabs/core/components/DataTable/components/ReorderGrip/ReorderGrip";
import { RowOpener } from "@ValenceLabs/core/components/DataTable/components/RowOpener/RowOpener";
import { SelectionBar } from "@ValenceLabs/core/components/DataTable/components/SelectionBar/SelectionBar";
import "@ValenceLabs/core/components/DataTable/data-table.css";
import { cn } from "@ValenceLabs/core/functions/cn";
import { reduced } from "@ValenceLabs/core/animations/reduced";

const ROWS_A_PAGE = 25;
const NEAR_THE_END = 240;
const EDGE_FADE = 32;
const ROW_GUESS = 48;
const DRAWN_BEYOND = 10;
const FLIP = { duration: 280, easing: "cubic-bezier(.23,1,.32,1)" };
const PRESSABLE =
  "button,a,input,textarea,select,label,[role=menuitem],[role=checkbox],[role=switch],.v-table-resize";

const nameOf = <Row extends RowData>(column: Column<typeof dataTableFeatures, Row>) => {
  const meta = column.columnDef.meta;
  if (meta?.name !== undefined) return meta.name;
  return typeof column.columnDef.header === "string" ? column.columnDef.header : column.id;
};

/** A table that sorts by any column, filters, searches, pages or scrolls without end, opens rows onto rows beneath, pins and resizes columns, ticks rows for acting on together, and reorders by dragging, with one highlight that slides down the rows. */
const DataTable = <Row extends RowData>({
  label,
  columns,
  rows,
  getRowId,
  getRowName,
  totalRows,
  hasMoreRows = false,
  onReachEnd,
  loadingMore = false,
  empty = "Nothing here yet.",
  onChooseRow,
  rowProps,
  expandsOnChoose = false,
  getSubRows,
  canOpen,
  openAtFirst = false,
  onReorder,
  toolbar,
  search = false,
  searchLabel = "Search",
  columnsMenu = false,
  resizable = false,
  pinned,
  selectable = false,
  selectionActions,
  pageSize = ROWS_A_PAGE,
  page: givenPage,
  onPageChange,
  growsOnScroll = false,
  virtual = false,
  height = "compact",
  sorting: givenSorting,
  onSortingChange,
  sortsHeldRows = false,
  look = "framed",
  widths = "set",
  className,
}: DataTableProps<Row>) => {
  const idOf = (row: Row, at: number) => getRowId?.(row) ?? String(at);
  const givenOrder = rows.map(idOf).join("\n");
  const [dragged, setDragged] = useState<{ from: string; ids: string[] } | null>(null);
  const dragOrder = dragged !== null && dragged.from === givenOrder ? dragged.ids : null;
  const byId = new Map(rows.map((row, at) => [idOf(row, at), row]));
  const ordered =
    dragOrder === null
      ? rows
      : dragOrder.flatMap((id) => {
          const row = byId.get(id);
          return row === undefined ? [] : [row];
        });
  const reordering = onReorder !== undefined && getRowId !== undefined && !virtual;
  const [announced, setAnnounced] = useState("");
  const [grabbed, setGrabbed] = useState<string | null>(null);
  const grabbing = useRef(grabbed);
  grabbing.current = grabbed;
  const [ownSorting, setOwnSorting] = useState<SortingState>([]);
  const [filters, setFilters] = useState<ColumnFiltersState>([]);
  const [searched, setSearched] = useState("");
  const [expanded, setExpanded] = useState<ExpandedState>(openAtFirst ? true : {});
  const [ticked, setTicked] = useState<RowSelectionState>({});
  const [ownPage, setOwnPage] = useState(0);
  const [shown, setShown] = useState(pageSize);
  const box = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLTableSectionElement>(null);
  const body = useRef<HTMLTableSectionElement>(null);
  const glide = useRef<HTMLSpanElement>(null);
  const tops = useRef(new Map<string, number>());

  const move = (id: string, by: -1 | 1) => {
    const ids = ordered.map(idOf);
    const from = ids.indexOf(id);
    const to = from + by;
    if (from === -1 || to < 0 || to >= ids.length) return false;
    const next = ids.filter((one) => one !== id);
    next.splice(to, 0, id);
    setDragged({ from: givenOrder, ids: next });
    setAnnounced(`Moved to ${to + 1} of ${ids.length}`);
    onReorder?.(next);
    return true;
  };

  const grab = (id: string) => (event: PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    setGrabbed(id);
  };

  const latest = useRef({ ordered, idOf, givenOrder, onReorder });
  useLayoutEffect(() => {
    latest.current = { ordered, idOf, givenOrder, onReorder };
  });

  useEffect(() => {
    if (grabbed === null) return undefined;
    const { ordered, idOf, givenOrder, onReorder } = latest.current;
    let order = ordered.map(idOf);
    const follow = (event: globalThis.PointerEvent) => {
      const list = body.current;
      if (list === null) return;
      const others = [
        ...list.querySelectorAll<HTMLTableRowElement>('tr[data-id][data-depth="0"]'),
      ].filter((row) => row.dataset.id !== grabbed);
      const before = others.filter((row) => {
        const edge = row.getBoundingClientRect();
        return edge.top + edge.height / 2 < event.clientY;
      }).length;
      const next = others.map((row) => row.dataset.id ?? "");
      next.splice(before, 0, grabbed);
      if (next.join("\n") === order.join("\n")) return;
      order = next;
      setDragged({ from: givenOrder, ids: next });
    };
    const drop = () => {
      setGrabbed(null);
      setAnnounced(`Moved to ${order.indexOf(grabbed) + 1} of ${order.length}`);
      onReorder?.(order);
    };
    window.addEventListener("pointermove", follow);
    window.addEventListener("pointerup", drop, { once: true });
    window.addEventListener("pointercancel", drop, { once: true });
    return () => {
      window.removeEventListener("pointermove", follow);
      window.removeEventListener("pointerup", drop);
      window.removeEventListener("pointercancel", drop);
    };
  }, [grabbed]);

  const added: DataTableColumn<Row>[] = [
    ...(reordering
      ? [
          {
            id: "reorder",
            header: "",
            size: 44,
            enableSorting: false,
            enableHiding: false,
            enableResizing: false,
            cell: ({ row }) => (
              <ReorderGrip
                label={`Move ${getRowName?.(row.original) ?? "row"}`}
                onMove={(by) => move(row.id, by)}
                onGrab={grab(row.id)}
              />
            ),
          } satisfies DataTableColumn<Row>,
        ]
      : []),
    ...(selectable
      ? [
          {
            id: "select",
            size: 44,
            enableSorting: false,
            enableHiding: false,
            enableResizing: false,
            header: ({ table }) => (
              <Checkbox
                label="Select every row on this page"
                hideLabel
                size="sm"
                checked={table.getIsAllPageRowsSelected()}
                indeterminate={table.getIsSomePageRowsSelected()}
                onCheckedChange={(on: boolean) => table.toggleAllPageRowsSelected(on)}
              />
            ),
            cell: ({ row }) => (
              <Checkbox
                label={`Select ${getRowName?.(row.original) ?? "row"}`}
                hideLabel
                size="sm"
                checked={row.getIsSelected()}
                onCheckedChange={(on: boolean) => row.toggleSelected(on)}
              />
            ),
          } satisfies DataTableColumn<Row>,
        ]
      : []),
    ...(!rows.some((row) => (getSubRows?.(row)?.length ?? 0) > 0 || canOpen?.(row) === true)
      ? []
      : [
          {
            id: "open",
            header: "",
            size: 44,
            enableSorting: false,
            enableHiding: false,
            enableResizing: false,
            cell: ({ row }) =>
              row.getCanExpand() ? (
                <RowOpener
                  open={row.getIsExpanded()}
                  label={`${row.getIsExpanded() ? "Close" : "Open"} ${getRowName?.(row.original) ?? "row"}`}
                  onToggle={() => row.toggleExpanded()}
                />
              ) : null,
          } satisfies DataTableColumn<Row>,
        ]),
  ];
  const addedIds = added.map((column) => column.id ?? "");

  const sorting: SortingState =
    onSortingChange === undefined
      ? ownSorting
      : givenSorting === null || givenSorting === undefined
        ? []
        : [{ id: givenSorting.id, desc: givenSorting.descending }];
  const everyRow = totalRows ?? rows.length;
  const lastPage = Math.max(0, Math.ceil(everyRow / pageSize) - 1);
  const page = Math.min(givenPage ?? ownPage, lastPage);
  const setPage = (next: number) => {
    setOwnPage(next);
    onPageChange?.(next);
  };
  const holding = Math.min(shown, Math.max(rows.length, pageSize));

  const table = useTable({
    features: dataTableFeatures,
    data: ordered,
    columns: [
      ...added,
      ...columns.map((column) =>
        column.meta?.filterOptions !== undefined && column.filterFn === undefined
          ? { ...column, filterFn: filterFn_equalsString }
          : column,
      ),
    ],
    ...(getRowId === undefined ? {} : { getRowId: (row: Row) => getRowId(row) }),
    ...(getSubRows === undefined ? {} : { getSubRows }),
    ...(canOpen === undefined
      ? {}
      : { getRowCanExpand: (row: { original: Row }) => canOpen(row.original) }),
    enableSorting: !reordering,
    defaultColumn: { enableHiding: false },
    enableColumnResizing: resizable,
    columnResizeMode: "onChange",
    globalFilterFn: filterFn_includesString,
    manualPagination: totalRows !== undefined || onReachEnd !== undefined,
    manualSorting: onSortingChange !== undefined && !sortsHeldRows,
    paginateExpandedRows: false,
    autoResetExpanded: false,
    autoResetPageIndex: false,
    initialState: {
      columnPinning: {
        start:
          (pinned?.start?.length ?? 0) + (pinned?.end?.length ?? 0) > 0
            ? [...addedIds, ...(pinned?.start ?? [])]
            : [],
        end: pinned?.end ?? [],
      },
    },
    state: {
      sorting,
      columnFilters: filters,
      globalFilter: searched,
      expanded,
      rowSelection: ticked,
      pagination:
        onReachEnd !== undefined || virtual
          ? { pageIndex: 0, pageSize: Math.max(rows.length, 1) }
          : growsOnScroll
            ? { pageIndex: 0, pageSize: holding }
            : { pageIndex: page, pageSize },
    },
    onSortingChange: (next) => {
      const resolved = typeof next === "function" ? next(sorting) : next;
      const [first] = resolved;
      setOwnSorting(resolved);
      onSortingChange?.(first === undefined ? null : { id: first.id, descending: first.desc });
      setPage(0);
    },
    onColumnFiltersChange: (next) => {
      setFilters(typeof next === "function" ? next(filters) : next);
      setPage(0);
    },
    onGlobalFilterChange: (next: Updater<string>) => {
      setSearched(typeof next === "function" ? next(searched) : next);
      setPage(0);
    },
    onExpandedChange: (next) => setExpanded(typeof next === "function" ? next(expanded) : next),
    onRowSelectionChange: (next) => setTicked(typeof next === "function" ? next(ticked) : next),
    onPaginationChange: (next) =>
      setPage(
        typeof next === "function" ? next({ pageIndex: page, pageSize }).pageIndex : next.pageIndex,
      ),
  });

  const drawnRows = table.getRowModel().rows;
  const leafHeaders = table.getHeaderGroups().at(-1)?.headers ?? [];
  const startPinned = leafHeaders.filter((header) => header.column.getIsPinned() === "start");
  const endPinned = leafHeaders.filter((header) => header.column.getIsPinned() === "end");
  const lastStart = startPinned.at(-1)?.column.id;
  const firstEnd = endPinned[0]?.column.id;
  const firstData = leafHeaders.find((header) => !addedIds.includes(header.column.id))?.column.id;
  const selectedRows = table.getSelectedRowModel().rows.map((row) => row.original);

  const virtualiser = useVirtualizer({
    count: virtual ? drawnRows.length : 0,
    getScrollElement: () => box.current,
    estimateSize: () => ROW_GUESS,
    overscan: DRAWN_BEYOND,
    scrollMargin: head.current?.offsetHeight ?? 0,
    getItemKey: (at) => drawnRows[at]?.id ?? at,
  });
  const inView = virtual ? virtualiser.getVirtualItems() : [];
  const measured = inView.length > 0;
  const roomAbove = measured ? (inView[0]?.start ?? 0) - virtualiser.options.scrollMargin : 0;
  const roomBelow = measured
    ? virtualiser.getTotalSize() - ((inView.at(-1)?.end ?? 0) - virtualiser.options.scrollMargin)
    : 0;
  const toDraw = !virtual
    ? drawnRows
    : measured
      ? inView.flatMap((item) => {
          const row = drawnRows[item.index];
          return row === undefined ? [] : [row];
        })
      : drawnRows.slice(0, 40);

  const edges = () => {
    const scroller = box.current;
    if (scroller === null) return;
    const across = Math.abs(scroller.scrollLeft);
    const set = (name: string, on: boolean) =>
      scroller.style.setProperty(name, on ? `${EDGE_FADE}px` : "0px");
    set("--fade-l", across > 1 && startPinned.length === 0);
    set(
      "--fade-r",
      across + scroller.clientWidth < scroller.scrollWidth - 1 && endPinned.length === 0,
    );
    set("--fade-t", scroller.scrollTop > 1);
    set("--fade-b", scroller.scrollTop + scroller.clientHeight < scroller.scrollHeight - 1);
    scroller.style.setProperty("--head", `${head.current?.offsetHeight ?? 0}px`);
    scroller.toggleAttribute("data-scrolled-across", across > 1);
    scroller.toggleAttribute(
      "data-more-across",
      across + scroller.clientWidth < scroller.scrollWidth - 1,
    );
  };

  const reachEnd = (scroller: HTMLElement) => {
    const near = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < NEAR_THE_END;
    if (!near) return;
    if (onReachEnd !== undefined) {
      if (hasMoreRows && !loadingMore) onReachEnd();
      return;
    }
    if (growsOnScroll && holding < rows.length) setShown(holding + pageSize);
  };

  useEffect(() => {
    const scroller = box.current;
    if (scroller === null) return undefined;
    edges();
    const watch = new ResizeObserver(edges);
    watch.observe(scroller);
    const grid = scroller.querySelector(":scope > .v-table-grid");
    if (grid !== null) watch.observe(grid);
    return () => watch.disconnect();
  });

  useEffect(() => {
    const scroller = box.current;
    if (scroller !== null && onReachEnd !== undefined && hasMoreRows && !loadingMore)
      reachEnd(scroller);
  });

  useLayoutEffect(() => {
    const list = body.current;
    if (list === null || virtual) return;
    const still = reduced();
    const next = new Map<string, number>();
    let moved = false;
    for (const row of list.querySelectorAll<HTMLTableRowElement>("tr[data-id]")) {
      const id = row.dataset.id ?? "";
      const top = row.offsetTop;
      const was = tops.current.get(id);
      next.set(id, top);
      if (was !== top) moved = true;
      if (!still && was !== undefined && was !== top && id !== grabbed)
        row.animate([{ transform: `translateY(${was - top}px)` }, { transform: "none" }], FLIP);
    }
    const before = tops.current;
    tops.current = next;
    if (!moved || pointer.current === null) return;
    const lit =
      grabbed === null
        ? list.querySelector<HTMLTableRowElement>(
            `tr[data-id="${CSS.escape(underPointer()?.dataset.id ?? "")}"]`,
          )
        : list.querySelector<HTMLTableRowElement>(`tr[data-id="${CSS.escape(grabbed)}"]`);
    if (lit === null) return;
    const was = before.get(lit.dataset.id ?? "");
    light(
      lit,
      !still && was !== undefined && was !== lit.offsetTop && lit.dataset.id !== grabbed
        ? { from: was }
        : "instant",
    );
  });

  useLayoutEffect(() => {
    const list = body.current;
    if (list === null) return undefined;
    let tall = list.offsetHeight;
    const follow = () => {
      if (list.offsetHeight === tall) return;
      tall = list.offsetHeight;
      if (pointer.current !== null && grabbing.current === null)
        relight.current(underPointer(), "instant");
    };
    const watch = new ResizeObserver(follow);
    watch.observe(list);
    return () => watch.disconnect();
  }, []);

  const pointer = useRef<{ x: number; y: number } | null>(null);

  const light = (
    row: HTMLTableRowElement | null,
    motion: "ease" | "instant" | { from: number } = "ease",
  ) => {
    const mark = glide.current;
    const scroller = box.current;
    for (const lit of body.current?.querySelectorAll("tr[data-lit]") ?? [])
      if (lit !== row) lit.removeAttribute("data-lit");
    if (mark === null || scroller === null) return;
    if (row === null) {
      mark.removeAttribute("data-on");
      return;
    }
    row.setAttribute("data-lit", "");
    const jump = !mark.hasAttribute("data-on") || motion !== "ease";
    if (jump) mark.style.setProperty("transition", "none");
    mark.style.setProperty("transform", `translateY(${row.offsetTop}px)`);
    mark.style.setProperty("height", `${row.offsetHeight}px`);
    mark.style.setProperty("width", `${scroller.scrollWidth}px`);
    const rows = body.current?.querySelectorAll("tr[data-id]");
    mark.toggleAttribute("data-first", rows?.[0] === row);
    mark.toggleAttribute(
      "data-last",
      rows?.[rows.length - 1] === row &&
        row.getBoundingClientRect().bottom >=
          (scroller.closest(".v-table") ?? scroller).getBoundingClientRect().bottom - 2,
    );
    if (jump) {
      void mark.offsetWidth;
      mark.style.removeProperty("transition");
    }
    if (typeof motion === "object")
      mark.animate(
        [
          { transform: `translateY(${motion.from}px)` },
          { transform: `translateY(${row.offsetTop}px)` },
        ],
        FLIP,
      );
    mark.setAttribute("data-on", "");
  };

  const relight = useRef(light);
  relight.current = light;

  const underPointer = () => {
    const at = pointer.current;
    const list = body.current;
    if (at === null || list === null) return null;
    const grid = list.closest("table");
    if (grid === null) return null;
    const edge = grid.getBoundingClientRect();
    if (at.x < edge.left || at.x > edge.right) return null;
    const y = at.y - edge.top;
    return (
      [...list.querySelectorAll<HTMLTableRowElement>("tr[data-id]")].find(
        (row) => y >= row.offsetTop && y < row.offsetTop + row.offsetHeight,
      ) ?? null
    );
  };

  const choose = (row: (typeof drawnRows)[number]) => {
    if (expandsOnChoose && row.getCanExpand()) {
      row.toggleExpanded();
      return;
    }
    onChooseRow?.(row.original);
  };
  const pressable = (row: (typeof drawnRows)[number]) =>
    onChooseRow !== undefined || (expandsOnChoose && row.getCanExpand());
  const fromControl = (event: MouseEvent<HTMLElement> | KeyboardEvent<HTMLElement>) =>
    event.target instanceof Element &&
    event.target !== event.currentTarget &&
    event.target.closest(PRESSABLE) !== null;

  const pinStyle = (column: Column<typeof dataTableFeatures, Row>) => {
    const side = column.getIsPinned();
    if (side === "start") return { insetInlineStart: column.getStart("start") };
    if (side === "end") return { insetInlineEnd: column.getAfter("end") };
    return undefined;
  };

  const cellAttributes = (column: Column<typeof dataTableFeatures, Row>) => {
    const meta = column.columnDef.meta;
    const side = column.getIsPinned();
    return {
      "data-pin": side === false ? undefined : side,
      "data-pin-edge": column.id === lastStart || column.id === firstEnd ? "" : undefined,
      "data-end": meta?.end === true ? "" : undefined,
      "data-center": meta?.center === true ? "" : undefined,
      "data-line": meta?.lineBefore === true ? "" : undefined,
      "data-phones": meta?.hidesOnPhones === true ? "hide" : undefined,
      "data-added": addedIds.includes(column.id) ? "" : undefined,
      "data-first": column.id === firstData ? "" : undefined,
    };
  };

  const filterMenu = (column: Column<typeof dataTableFeatures, Row>, name: string) => {
    const value = column.getFilterValue();
    return (
      <DropdownGroup label={name}>
        <DropdownRadioGroup
          value={typeof value === "string" ? value : "all"}
          onValueChange={(next: string) => column.setFilterValue(next === "all" ? undefined : next)}
        >
          <DropdownRadioItem value="all" closeOnClick>
            All
          </DropdownRadioItem>
          {(column.columnDef.meta?.filterOptions ?? []).map((option) => (
            <DropdownRadioItem key={option.id} value={option.id} closeOnClick>
              {option.label}
            </DropdownRadioItem>
          ))}
        </DropdownRadioGroup>
      </DropdownGroup>
    );
  };

  const sortMark = (direction: false | "asc" | "desc") => {
    if (direction === "asc")
      return (
        <ArrowUp
          className="v-table-sort size-3 flex-none data-idle:opacity-0 data-idle:[transition:opacity_0.15s_ease] pointer-fine:[th:hover_&[data-idle]]:opacity-45 [th:focus-within_&[data-idle]]:opacity-45"
          aria-hidden="true"
        />
      );
    if (direction === "desc")
      return (
        <ArrowDown
          className="v-table-sort size-3 flex-none data-idle:opacity-0 data-idle:[transition:opacity_0.15s_ease] pointer-fine:[th:hover_&[data-idle]]:opacity-45 [th:focus-within_&[data-idle]]:opacity-45"
          aria-hidden="true"
        />
      );
    return (
      <ChevronsUpDown
        className="v-table-sort size-3 flex-none data-idle:opacity-0 data-idle:[transition:opacity_0.15s_ease] pointer-fine:[th:hover_&[data-idle]]:opacity-45 [th:focus-within_&[data-idle]]:opacity-45"
        data-idle=""
        aria-hidden="true"
      />
    );
  };

  const pageCount =
    totalRows === undefined
      ? table.getPageCount() + (hasMoreRows ? 1 : 0)
      : Math.max(1, Math.ceil(totalRows / pageSize));
  const from = page * pageSize + 1;
  const to = Math.min((page + 1) * pageSize, everyRow);
  const hideable = table
    .getAllLeafColumns()
    .filter((column) => column.getCanHide() && !addedIds.includes(column.id));
  const ticking = selectable && selectedRows.length > 0;
  const hasBar = search || toolbar !== undefined || columnsMenu || selectable;
  const columnCount = table.getVisibleLeafColumns().length;

  return (
    <div
      className={cn(
        "v-table flex min-w-0 flex-col font-sans text-text [--surface:var(--color-raised)] [--line:var(--color-border)] [--pad:16px] [&:dir(rtl)]:[--ahead:left] [&:dir(rtl)]:[--behind:right] data-[look=framed]:overflow-hidden data-[look=framed]:[border:1px_solid_var(--line)] [--frame-r:calc(64px*var(--round))] [.v-card-body_&]:[--frame-r:var(--inner-r)] data-[look=framed]:rounded-(--frame-r) data-[look=framed]:bg-(--surface) data-[look=flush]:p-px data-[look=flush]:[--surface:var(--color-raised)] data-grabbing:cursor-grabbing! data-grabbing:select-none [&[data-grabbing]_*]:cursor-grabbing! [&[data-grabbing]_*]:select-none [&[data-look=flush]_.v-table-grid_th]:text-muted",
        className,
      )}
      data-look={look}
      data-pinned={startPinned.length + endPinned.length > 0 ? "" : undefined}
      data-grabbing={grabbed === null ? undefined : ""}
    >
      {hasBar ? (
        <div className="flex min-h-14 flex-wrap items-center gap-2 [padding:10px_12px] [border-block-end:1px_solid_var(--line)] [.v-table[data-look=flush]_&]:px-0">
          {ticking ? (
            <SelectionBar
              count={selectedRows.length}
              total={table.getFilteredRowModel().rows.length}
              onSelectAll={() => table.toggleAllRowsSelected(true)}
              onClear={() => table.resetRowSelection()}
            >
              {selectionActions?.(selectedRows)}
            </SelectionBar>
          ) : (
            <>
              {search ? (
                <Input
                  size="sm"
                  icon={Search}
                  placeholder={searchLabel}
                  aria-label={searchLabel}
                  value={searched}
                  onChange={(event) => {
                    setSearched(event.currentTarget.value);
                    setPage(0);
                  }}
                  className="flex-[0_1_260px]"
                />
              ) : null}
              <span className="flex flex-1 flex-wrap items-center justify-end gap-2">
                {toolbar}
              </span>
              {columnsMenu ? (
                <Button variant="secondary" size="sm" icon={Columns2}>
                  Columns
                  <ButtonMenu>
                    <DropdownGroup label="Show">
                      {hideable.map((column) => (
                        <DropdownCheckboxItem
                          key={column.id}
                          checked={column.getIsVisible()}
                          onCheckedChange={(on: boolean) => column.toggleVisibility(on)}
                          closeOnClick={false}
                        >
                          {nameOf(column)}
                        </DropdownCheckboxItem>
                      ))}
                    </DropdownGroup>
                  </ButtonMenu>
                </Button>
              ) : null}
            </>
          )}
        </div>
      ) : null}
      <div
        ref={box}
        className="relative overflow-auto overscroll-contain [--fade-l:0px] [--fade-r:0px] [--fade-t:0px] [--fade-b:0px] [--head:0px] [mask-image:linear-gradient(to_right,transparent,var(--color-black)_var(--fade-l),var(--color-black)_calc(100%_-_var(--fade-r)),transparent),linear-gradient(to_bottom,var(--color-black)_var(--head),transparent_var(--head),var(--color-black)_calc(var(--head)_+_var(--fade-t)),var(--color-black)_calc(100%_-_var(--fade-b)),transparent)] [mask-composite:intersect] data-[height=compact]:max-h-[28rem] data-[height=short]:max-h-[12.5rem] data-[height=fill]:max-h-[calc(100dvh_-_16rem)] [.v-table[data-look=flush]_&]:rounded-[calc(var(--r,1px)_-_1px)] [.v-table[data-look=flush]_&]:[corner-shape:inherit] [&[data-scrolled-across]_[data-pin=start][data-pin-edge]::after]:opacity-100 [&[data-more-across]_[data-pin=end][data-pin-edge]::after]:opacity-100"
        data-height={height}
        onScroll={(event) => {
          edges();
          reachEnd(event.currentTarget);
          light(null);
        }}
      >
        <span
          ref={glide}
          className="pointer-events-none absolute top-0 [left:0] z-0 h-0 rounded-none bg-wash opacity-0 [transition:transform_0.2s_var(--ease-out),height_0.2s_var(--ease-out),opacity_0.15s_ease] motion-reduce:[transition:none] motion-reduce:animate-none data-on:opacity-100 [&[data-last]]:[border-end-start-radius:calc(var(--frame-r)_-_1px)] [&[data-last]]:[border-end-end-radius:calc(var(--frame-r)_-_1px)] [.v-table[data-look=flush]_&[data-last]]:[border-end-start-radius:calc(var(--r,1px)_-_1px)] [.v-table[data-look=flush]_&[data-last]]:[border-end-end-radius:calc(var(--r,1px)_-_1px)] [.v-table[data-pinned]_&]:z-3"
          aria-hidden="true"
        />
        <table
          className="v-table-grid table-fixed border-separate border-spacing-0 text-[14px] data-[widths=fit]:w-full data-[widths=fit]:table-auto [&_th]:[padding:1px_var(--pad)_0] [&_th]:[text-align:start] [&_th]:align-middle [&_th]:whitespace-nowrap [&_th]:overflow-hidden [&_th]:text-ellipsis [&_td]:[padding:0_var(--pad)] [&_td]:[text-align:start] [&_td]:align-middle [&_td]:whitespace-nowrap [&_td]:overflow-hidden [&_td]:text-ellipsis [&_td]:bg-clip-padding [&_th]:sticky [&_th]:top-0 [&_th]:z-4 [&_th]:h-10 [&_th]:[border-block-end:1px_solid_var(--line)] [&_th]:[background:var(--surface)] [&_th]:text-[12px] [&_th]:font-medium [&_th]:text-muted [&_td]:relative [&_td]:z-1 [&_td]:h-12 [&_td]:[border-block-end:1px_solid_color-mix(in_oklab,var(--color-text)_6%,transparent)] [&_td]:[--lit:transparent] [&_td]:[--tick:transparent] [&_td]:[box-shadow:inset_0_0_0_999px_var(--lit),inset_0_0_0_999px_var(--tick)] [&_td]:[transition:box-shadow_0.15s_ease] [&_tbody_tr:last-child_td]:[border-block-end:0] [&_td[data-end]]:[text-align:end] [&_th[data-end]]:[text-align:end] [&_td[data-end]]:tabular-nums [&_[data-line]]:[border-inline-start:1px_solid_var(--line)] [&_[data-added]]:px-0 [&_[data-added]]:[text-align:center] [&_[data-added]]:text-clip [&_tr[data-depth]:not([data-depth='0'])_td[data-first]]:ps-[calc(var(--pad)_+_22px)] [&_tr[data-depth='2']_td[data-first]]:ps-[calc(var(--pad)_+_44px)] [&_tr:not([data-depth='0'])_td]:h-auto [&_tr:not([data-depth='0'])_td]:text-muted [&_[data-pin]]:sticky [&_[data-pin]]:z-2 [&_[data-pin]]:[background:var(--surface)] [&_th[data-pin]]:z-5 [&_[data-pin-edge]::after]:pointer-events-none [&_[data-pin-edge]::after]:absolute [&_[data-pin-edge]::after]:top-0 [&_[data-pin-edge]::after]:bottom-0 [&_[data-pin-edge]::after]:w-3.5 [&_[data-pin-edge]::after]:opacity-0 [&_[data-pin-edge]::after]:[transition:opacity_0.2s_ease] [&_[data-pin-edge]::after]:[content:''] [&_[data-pin=start][data-pin-edge]::after]:[inset-inline-end:-14px] [&_[data-pin=start][data-pin-edge]::after]:[background:linear-gradient(to_var(--ahead,right),color-mix(in_oklab,var(--color-black)_22%,transparent),transparent)] [&_[data-pin=end][data-pin-edge]::after]:[inset-inline-start:-14px] [&_[data-pin=end][data-pin-edge]::after]:[background:linear-gradient(to_var(--behind,left),color-mix(in_oklab,var(--color-black)_22%,transparent),transparent)] [&_[data-pin-edge]]:overflow-visible [&_tr[data-pressable]]:cursor-pointer [&_tr[data-pressable]]:[outline:none] [&_tr[data-pressable]:focus-visible_td]:[box-shadow:inset_0_2px_0_var(--color-ring),inset_0_-2px_0_var(--color-ring)] [&_tr[data-pressable]:focus-visible_td:first-child]:[box-shadow:inset_2px_2px_0_var(--color-ring),inset_0_-2px_0_var(--color-ring)] [&_tr[data-pressable]:focus-visible_td:last-child]:[box-shadow:inset_-2px_2px_0_var(--color-ring),inset_0_-2px_0_var(--color-ring)] [&_tr[data-grabbed]_td]:[background:color-mix(in_oklab,var(--color-text)_7%,var(--surface))] [&_tr[data-grabbed]_td]:[box-shadow:0_1px_0_var(--line),0_-1px_0_var(--line)] [&_tr[data-grabbed]]:relative [&_tr[data-grabbed]]:z-6 [@media(max-width:640px)]:[&_[data-phones='hide']]:hidden [&_[data-added]_.v-check]:flex [&_[data-added]_.v-check]:items-center [&_[data-added]_.v-check]:justify-center [&_[data-added]_.v-check]:gap-0 [&_[data-added]_.v-check-box]:m-0 [&_[data-added]_.v-th]:justify-center [&_th[data-added]_.v-table-th]:justify-center [&_.v-check-box[data-unchecked]]:bg-transparent [&_[data-center]]:px-0 [&_[data-center]]:[text-align:center] [&_tr[data-selected]_td]:[--tick:color-mix(in_oklab,var(--color-primary)_9%,transparent)] [&_tr[data-drop]_td]:[--tick:color-mix(in_oklab,var(--color-accent)_18%,transparent)] [&_th[data-end]_.v-table-th]:justify-end [&_th[data-end]_.v-table-sorter:not([aria-haspopup])]:justify-end [&_th[data-end]_.v-table-sorter_.v-table-sort]:order-[-1] [&_th[data-end]_.v-table-sorter_.v-table-sort]:[margin-inline:0_auto] [&_.v-table-th>:is(.v-table-sorter,.v-btn-group)]:[margin-inline:-9px_-7px] [&_.v-table-th>.v-table-sorter]:[padding-inline:9px_7px] [&_.v-table-th>.v-btn-group>.v-table-sorter]:ps-[9px] [&_th[data-end]_.v-table-sorter>.v-btn-text]:justify-end"
          data-widths={widths}
          aria-label={label}
          aria-rowcount={virtual || onReachEnd !== undefined ? (totalRows ?? -1) : undefined}
          style={widths === "fit" ? undefined : { width: `max(100%, ${table.getTotalSize()}px)` }}
        >
          <colgroup>
            {leafHeaders.map((header) => (
              <col
                key={header.id}
                style={
                  widths === "fit" || header.column.columnDef.meta?.fills === true
                    ? undefined
                    : { width: header.getSize() }
                }
              />
            ))}
          </colgroup>
          <thead ref={head}>
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                {group.headers.map((header) => {
                  const meta = header.column.columnDef.meta;
                  const filterValue = header.column.getFilterValue();
                  const name = nameOf(header.column);
                  return (
                    <th
                      key={header.id}
                      scope="col"
                      colSpan={header.colSpan}
                      style={pinStyle(header.column)}
                      aria-sort={
                        header.column.getIsSorted() === "asc"
                          ? "ascending"
                          : header.column.getIsSorted() === "desc"
                            ? "descending"
                            : undefined
                      }
                      {...cellAttributes(header.column)}
                    >
                      <div className="v-table-th flex min-w-0 items-center gap-0.5 [&>.v-table-sorter]:min-w-0 [&>.v-table-sorter]:flex-1 [&>.v-table-sorter]:[margin-inline:-8px] [&>.v-btn-group]:min-w-0 [&>.v-btn-group]:flex-1 [&>.v-btn-group]:[margin-inline:-8px] [&>.v-btn-group>.v-table-sorter:first-child]:min-w-0 [&>.v-btn-group>.v-table-sorter:first-child]:flex-1 [&>.v-btn-group>[aria-haspopup]]:text-inherit [&>.v-btn-group>[aria-haspopup]]:opacity-60 [&&>.v-btn-group>[data-marked]]:text-primary [&&>.v-btn-group>[data-marked]]:opacity-100 [&>.v-btn-group[data-split]>.v-table-sorter:not(:first-child)]:justify-center [&>.v-btn-group[data-split]>.v-table-sorter:not(:first-child)]:ps-0">
                        {header.isPlaceholder ? null : header.column.getCanSort() ? (
                          <Button
                            variant="ghost"
                            size="xs"
                            tooltip={false}
                            className="v-table-sorter justify-start font-medium data-sorted:text-text [&_.v-table-sort]:ms-auto [&>.v-btn-text]:min-w-0 [&>.v-btn-text]:flex-1"
                            data-sorted={header.column.getIsSorted() === false ? undefined : ""}
                            onClick={header.column.getToggleSortingHandler()}
                          >
                            {meta?.filterOptions === undefined ? (
                              <>
                                {drawnCell(header.column.columnDef.header, header.getContext())}
                                {sortMark(header.column.getIsSorted())}
                              </>
                            ) : (
                              <ButtonContainer>
                                {drawnCell(header.column.columnDef.header, header.getContext())}
                                {sortMark(header.column.getIsSorted())}
                                <ButtonSplit
                                  label={meta.filterLabel ?? `Filter ${name}`}
                                  icon={Filter}
                                  marked={filterValue !== undefined}
                                  align="start"
                                >
                                  {filterMenu(header.column, name)}
                                </ButtonSplit>
                              </ButtonContainer>
                            )}
                          </Button>
                        ) : (
                          <>
                            {drawnCell(header.column.columnDef.header, header.getContext())}
                            {meta?.filterOptions === undefined ? null : (
                              <Button
                                variant="ghost"
                                size="xs"
                                icon={Filter}
                                label={meta.filterLabel ?? `Filter ${name}`}
                                className="text-inherit opacity-55 data-filtered:text-primary data-filtered:opacity-100"
                                data-filtered={filterValue === undefined ? undefined : ""}
                              >
                                <ButtonMenu>{filterMenu(header.column, name)}</ButtonMenu>
                              </Button>
                            )}
                          </>
                        )}
                      </div>
                      {header.column.getCanResize() ? (
                        <span
                          className="absolute top-2 bottom-2 [right:-4px] w-[9px] cursor-col-resize touch-none select-none [&::after]:absolute [&::after]:top-0 [&::after]:bottom-0 [&::after]:[left:4px] [&::after]:w-px [&::after]:bg-(--line) [&::after]:[transition:background-color_0.15s_ease,width_0.15s_ease,left_0.15s_ease] [&::after]:[content:''] pointer-fine:[&:hover::after]:[left:3px] pointer-fine:[&:hover::after]:w-[3px] pointer-fine:[&:hover::after]:rounded-[999px] pointer-fine:[&:hover::after]:bg-muted [&[data-resizing]::after]:[left:3px] [&[data-resizing]::after]:w-[3px] [&[data-resizing]::after]:rounded-[999px] [&[data-resizing]::after]:bg-primary"
                          role="separator"
                          aria-orientation="vertical"
                          aria-label={`Resize ${name}`}
                          data-resizing={header.column.getIsResizing() ? "" : undefined}
                          onPointerDown={header.getResizeHandler()}
                          onDoubleClick={() => header.column.resetSize()}
                        />
                      ) : null}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody
            ref={body}
            onPointerMove={(event) => {
              if (event.pointerType !== "mouse") return;
              pointer.current = { x: event.clientX, y: event.clientY };
              if (grabbed === null)
                light(
                  event.target instanceof Element
                    ? event.target.closest<HTMLTableRowElement>("tr[data-id]")
                    : null,
                );
            }}
            onPointerLeave={() => {
              pointer.current = null;
              if (grabbed === null) light(null);
            }}
          >
            {drawnRows.length === 0 ? (
              <tr>
                <td
                  colSpan={columnCount}
                  className="h-auto! [padding:28px_var(--pad)]! [text-align:center]! whitespace-normal! text-muted"
                >
                  {empty}
                </td>
              </tr>
            ) : (
              <>
                {roomAbove > 0 ? (
                  <tr aria-hidden="true">
                    <td
                      colSpan={columnCount}
                      className="h-0 p-0! [border:0]!"
                      style={{ height: roomAbove }}
                    />
                  </tr>
                ) : null}
                {toDraw.map((row) => {
                  const cells = [
                    ...row.getStartVisibleCells(),
                    ...row.getCenterVisibleCells(),
                    ...row.getEndVisibleCells(),
                  ];
                  const opens = pressable(row);
                  const { selected: isPicked, ...extra } = rowProps?.(row.original) ?? {};
                  return (
                    <tr
                      key={row.id}
                      ref={virtual ? virtualiser.measureElement : undefined}
                      data-index={virtual ? row.index : undefined}
                      data-id={row.id}
                      data-depth={row.depth}
                      data-pressable={opens || extra.onClick !== undefined ? "" : undefined}
                      data-selected={row.getIsSelected() || isPicked === true ? "" : undefined}
                      data-grabbed={row.id === grabbed ? "" : undefined}
                      tabIndex={opens ? 0 : undefined}
                      aria-expanded={row.getCanExpand() ? row.getIsExpanded() : undefined}
                      onClick={
                        opens
                          ? (event) => {
                              if (!fromControl(event)) choose(row);
                            }
                          : undefined
                      }
                      onKeyDown={
                        opens
                          ? (event) => {
                              if (
                                event.target === event.currentTarget &&
                                (event.key === "Enter" || event.key === " ")
                              ) {
                                event.preventDefault();
                                choose(row);
                              }
                            }
                          : undefined
                      }
                      {...extra}
                      onFocus={(event) => {
                        if (event.target === event.currentTarget) light(event.currentTarget);
                        extra.onFocus?.(event);
                      }}
                    >
                      {cells.map((cell) => (
                        <td
                          key={cell.id}
                          style={pinStyle(cell.column)}
                          {...cellAttributes(cell.column)}
                        >
                          {row.depth > 0 ? (
                            <div className="grid grid-rows-[1fr] [transition:grid-template-rows_0.28s_var(--ease-out),opacity_0.22s_ease] starting:grid-rows-[0fr] starting:opacity-0 motion-reduce:[transition:none] motion-reduce:animate-none [&>div]:flex [&>div]:min-h-0 [&>div]:items-center [&>div]:overflow-hidden [&>div>*]:my-2.5 [&>div:not(:has(>*))]:py-3 [.v-table-grid_td[data-end]_&>div]:justify-end">
                              <div>{drawnCell(cell.column.columnDef.cell, cell.getContext())}</div>
                            </div>
                          ) : (
                            drawnCell(cell.column.columnDef.cell, cell.getContext())
                          )}
                        </td>
                      ))}
                    </tr>
                  );
                })}
                {roomBelow > 0 ? (
                  <tr aria-hidden="true">
                    <td
                      colSpan={columnCount}
                      className="h-0 p-0! [border:0]!"
                      style={{ height: roomBelow }}
                    />
                  </tr>
                ) : null}
                {loadingMore ? (
                  <tr>
                    <td
                      colSpan={columnCount}
                      className="[text-align:center]! text-[13px] text-muted [&>*]:align-middle [&_.v-spinner]:me-2"
                    >
                      <Spinner label="Loading more" size="sm" />
                      <span>Loading more</span>
                    </td>
                  </tr>
                ) : null}
              </>
            )}
          </tbody>
        </table>
      </div>
      {reordering ? (
        <p aria-live="polite" className="sr-only">
          {announced}
        </p>
      ) : null}
      {onReachEnd !== undefined || virtual ? (
        <p className="m-0 flex min-h-12 items-center justify-start [padding:6px_8px_6px_16px] [border-block-start:1px_solid_var(--line)] text-[12px] text-muted tabular-nums [&_.v-pagination]:flex-1">
          {drawnRows.length.toLocaleString()}
          {totalRows === undefined ? "" : ` of ${totalRows.toLocaleString()}`} rows
        </p>
      ) : growsOnScroll ? (
        holding >= rows.length ? null : (
          <p className="m-0 flex min-h-12 items-center justify-start [padding:6px_8px_6px_16px] [border-block-start:1px_solid_var(--line)] text-[12px] text-muted tabular-nums [&_.v-pagination]:flex-1">
            Showing {holding} of {rows.length}; scroll for more
          </p>
        )
      ) : pageCount <= 1 ? null : (
        <div className="flex min-h-12 items-center justify-end m-0 [padding:6px_8px_6px_16px] [border-block-start:1px_solid_var(--line)] [&_.v-pagination]:flex-1">
          <Pagination
            look="arrows"
            label={label}
            count={pageCount}
            page={page}
            onPageChange={setPage}
            summary={
              hasMoreRows
                ? `Rows ${from.toLocaleString()}–${to.toLocaleString()}`
                : `Rows ${from.toLocaleString()}–${to.toLocaleString()} of ${everyRow.toLocaleString()}`
            }
          />
        </div>
      )}
    </div>
  );
};
DataTable.displayName = "DataTable";

export { DataTable };
