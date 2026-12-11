import { Icon } from '@ValenceUI/Icon';
import {
  ArrowDown as ArrowDownIcon,
  ArrowUp as ArrowUpIcon,
  ChevronsUpDown as ChevronsUpDownIcon,
  MoveLeft as MoveLeftIcon,
  MoveRight as MoveRightIcon,
  Filter as FilterIcon,
} from '@keyline-icons/react';
import { Fragment, useEffect, useRef, useState } from 'react';
import { AnimatePresence, Reorder, motion, useReducedMotionConfig } from 'motion/react';
import { spring, stillTransition } from '@ValenceUI/animations/reveal';
import { useRoomBelow } from '@ValenceUI/useRoomBelow';
import { useTable } from '@tanstack/react-table';
import { useVirtualizer } from '@tanstack/react-virtual';
import { Button } from '@ValenceUI/Button';
import { cn } from '@ValenceUI/cn';
import { TABLE_LOOKS } from '@ValenceUI/tokens/tableLooks';
import { OptionMenu } from '@ValenceUI/OptionMenu';
import { RowHighlight } from './components/RowHighlight/RowHighlight';
import { ScrollTrack } from '@ValenceUI/ScrollTrack';
import { dataTableFeatures } from './dataTableFeatures';
import { DrawnCell } from './DrawnCell';
import { ReorderRow } from './components/ReorderRow/ReorderRow';
import { ReorderGrip } from './components/ReorderGrip/ReorderGrip';
import type {
  ColumnFiltersState,
  ExpandedState,
  Renderable,
  RowData,
  SortingState,
} from '@tanstack/react-table';
import type { ReactNode } from 'react';
import type { DataTableColumn, DataTableProps } from './DataTable.types';
import { say } from '@ValenceI18n/say';

/**
 * Whether a column draws something with a function of its own, rather than handing over something
 * already drawn.
 *
 * @param drawing - What the column said to draw.
 * @returns Whether it must be called to find out.
 */
const isDrawnByHand = <Props,>(
  drawing: Renderable<Props>,
): drawing is (context: Props) => ReactNode => typeof drawing === 'function';

/**
 * What a column says to draw, drawn: called where it draws with a function of its own, and taken as
 * it stands where it is already something drawn.
 *
 * @param drawing - What the column said to draw.
 * @param context - The cell or header to draw it for.
 * @returns What to put there.
 */
const drawnBy = <Props,>(drawing: Renderable<Props>, context: Props): ReactNode => {
  if (isDrawnByHand(drawing)) {
    return drawing(context);
  }

  return typeof drawing === 'function' ? null : drawing;
};

const ROWS_A_PAGE = 25;

const NEAR_THE_END = 200;

const SIDE_FADE = 32;

const DRAWN_BEFORE_MEASURED = 40;

const ROW_GUESS = 56;

const DRAWN_BEYOND = 10;

const SHRINKS = 'w-px whitespace-nowrap [&:not(:last-child)]:pe-0 sm:[&:not(:last-child)]:pe-0';

const FILLS = 'w-full min-w-64 max-w-0';

const BAND = TABLE_LOOKS.band;

const LINE_BEFORE =
  'border-s border-[var(--surface-line)] in-[.valence-card-face]:border-[var(--card-face-line)]';

const STRIPES =
  '[&>tr:not(:last-child)>td]:border-b [&>tr>td]:border-[color-mix(in_oklab,var(--color-text)_6%,transparent)]';

const HEIGHT_CLASSES = {
  compact: 'max-h-[28rem]',
  short: 'max-h-[12.5rem]',
  fill: 'max-h-[calc(100dvh-16rem)]',
  parent: 'min-h-0 flex-1',
  fills: '',
  whole: '',
} as const;

/**
 * A table of things that can be sorted by any column and paged through, with the single highlight
 * that follows the pointer down the rows. Rows can lead somewhere; where they do, the whole row is
 * the press target rather than a link inside it.
 *
 * A table wider than its room scrolls across, and the edge with more beyond it fades out, so a
 * column cut off at the side of a phone reads as one to scroll to rather than as the last one.
 *
 * @param label - What the table lists, read out to anybody who cannot see it.
 * @param columns - The columns, each saying how to read a row and whether it can be sorted by.
 * @param rows - The things to list.
 * @param totalRows - How many rows there are in all, where the caller holds only the page being
 *   shown and reads each one from a server. The table then pages by this count rather than by the
 *   rows it was given, and shows them as they come instead of cutting a page out of them.
 * @param hasMoreRows - Whether more rows can be read beyond those given, where how many is not
 *   known: the table pages through what it holds, names no total, and keeps the next page open,
 *   telling `onPageChange` so the caller reads the rest.
 * @param emptyMessage - What to say when there are none, rather than showing an empty grid.
 * @param onChooseRow - Told which row was pressed, where rows lead somewhere.
 * @param expandsOnChoose - Whether pressing a row with rows beneath it opens or shuts them instead
 *   of choosing it, so a group opens where it is and only its own rows lead somewhere.
 * @param onReorder - Told every row's id in its new order once a row is dragged to another place,
 *   or moved a place up or down with the arrow keys on the handle the table then draws at the start
 *   of each row, which says where the row has gone to anybody listening; the columns are not sorted
 *   then, since a sorted table has no order of its own to change.
 * @param getRowId - Names a row by what it is about rather than where it sits, so a row a person
 *   is mid-interaction with keeps its own identity when a live update inserts or reorders around it.
 * @param getRowName - What a row is called, for the name of the handle it is moved by.
 * @param toolbar - Controls to sit above the table, such as a search box.
 * @param getSubRows - The rows that open beneath a row, such as a series' episodes, drawn in the
 *   same columns and indented by how deep they sit, sliding open and shut. A cell opens and closes
 *   its own row through the row it is handed; the rows beneath it do not count towards a page.
 * @param isOpenAtFirst - Whether every row with rows beneath it starts open rather than shut.
 * @param pageSize - How many rows to show at once.
 * @param page - Which page to show, counted from nothing, where the caller keeps it — so it survives
 *   the table being drawn again elsewhere, and can be carried in an address.
 * @param onPageChange - Told each time the page changes, where the caller keeps it.
 * @param growsOnScroll - Whether reaching the bottom loads more rather than paging.
 * @param isVirtual - Whether only the rows in view, and a few either side, are drawn, for a table
 *   long enough that drawing every row would slow the page; rows cannot be reordered by hand then.
 *   Until the table has room to measure, the first rows are drawn in full rather than none.
 * @param canOpen - Whether a row opens onto rows beneath it before they are known, for rows the
 *   caller reads only once they are opened.
 * @param onReachEnd - Told the bottom was reached with every row given already shown, where the
 *   caller reads more from a server as the table is scrolled: every row given is shown, `totalRows`
 *   says how many there are in all, and `hasMoreRows` whether any are left to read.
 * @param height - Whether the table caps at a modest height, reaches for the bottom of the
 *   viewport, for a page that is otherwise this table alone, takes whatever room its parent gives
 *   it, as in a dialog whose table is the part that scrolls, or stands exactly as tall as the room
 *   left below it, reaching the foot of the screen however little it holds, so the page stays still
 *   and only the table scrolls, about four rows, for a table set among other things on a page, or
 *   as tall as every row, for a short list in something that scrolls itself.
 *   Wherever it scrolls, an edge with more beyond it fades, the top one below the header row.
 * @param sorting - How the rows are sorted, where the caller sorts them itself, such as on a server.
 * @param onSortingChange - Told how to sort them instead, which makes the sorting the caller's.
 * @param sortsHeldRows - With `onSortingChange`, whether the table still sorts the rows it holds
 *   itself, the caller only keeping which way they are sorted — so a list it remembers per place
 *   comes back sorted the way it was left, without the caller sorting anything.
 * @param filters - What each column is filtered to, where the caller filters the rows itself.
 * @param onFiltersChange - Told what a column is filtered to now, which makes filtering the caller's.
 * @param className - Extra classes for the caller's own layout.
 */
const DataTable = <Row extends RowData>({
  label,
  columns,
  rows,
  totalRows,
  hasMoreRows = false,
  emptyMessage = say('ui.dataTable.nothingHereYet'),
  onChooseRow,
  expandsOnChoose = false,
  getRowId,
  getRowName,
  toolbar,
  getSubRows,
  isOpenAtFirst = false,
  onReorder,
  pageSize = ROWS_A_PAGE,
  page: givenPage,
  onPageChange,
  growsOnScroll = false,
  isVirtual = false,
  onReachEnd,
  canOpen,
  height = 'compact',
  sorting: givenSorting,
  onSortingChange,
  sortsHeldRows = false,
  filters: givenFilters,
  onFiltersChange,
  className,
}: DataTableProps<Row>) => {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [dragged, setDragged] = useState<{ from: string; ids: string[] } | null>(null);
  const idOf = (row: Row, at: number): string => getRowId?.(row) ?? at.toString();
  const givenOrder = rows.map(idOf).join('\n');
  const isReordering = onReorder !== undefined && getRowId !== undefined && !isVirtual;
  const dragOrder = dragged !== null && dragged.from === givenOrder ? dragged.ids : null;
  const orderedRows =
    dragOrder === null
      ? rows
      : dragOrder.flatMap((id) => rows.filter((row, at) => idOf(row, at) === id));
  const [moved, setMoved] = useState('');

  const move = (id: string, by: -1 | 1): boolean => {
    const ids = orderedRows.map(idOf);
    const from = ids.indexOf(id);
    const to = from + by;

    if (from === -1 || to < 0 || to >= ids.length) {
      return false;
    }

    const next = ids.filter((one) => one !== id);

    next.splice(to, 0, id);
    setDragged({ from: givenOrder, ids: next });
    setMoved(
      say('ui.dataTable.movedToAtOfCount', {
        at: (to + 1).toLocaleString(),
        count: ids.length.toLocaleString(),
      }),
    );
    onReorder?.(next);

    return true;
  };

  const gripColumn: DataTableColumn<Row> = {
    id: 'reorder',
    header: '',
    enableSorting: false,
    meta: { shrinks: true },
    cell: ({ row }) => (
      <ReorderGrip
        label={
          getRowName === undefined
            ? say('common.move')
            : say('screens.filesPanel.moveEntryDialog.moveName', { name: getRowName(row.original) })
        }
        onMove={(by) => move(row.id, by)}
      />
    ),
  };
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [expanded, setExpanded] = useState<ExpandedState>(isOpenAtFirst ? true : {});
  const [ownPage, setOwnPage] = useState(0);
  const [shown, setShown] = useState(pageSize);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const room = useRoomBelow(containerRef, height === 'fills');
  const [beside, setBeside] = useState({
    isBefore: false,
    isAfter: false,
    isRtl: false,
    isAbove: false,
    isBelow: false,
  });

  const measureBeside = (box: HTMLElement) => {
    const travelled = Math.abs(box.scrollLeft);
    const next = {
      isBefore: travelled > 1,
      isAfter: travelled + box.clientWidth < box.scrollWidth - 1,
      isRtl: getComputedStyle(box).direction === 'rtl',
      isAbove: box.scrollTop > 1,
      isBelow: box.scrollTop + box.clientHeight < box.scrollHeight - 1,
    };

    setBeside((before) =>
      before.isBefore === next.isBefore &&
      before.isAfter === next.isAfter &&
      before.isRtl === next.isRtl &&
      before.isAbove === next.isAbove &&
      before.isBelow === next.isBelow
        ? before
        : next,
    );
  };

  useEffect(() => {
    const box = containerRef.current;

    if (box === null || typeof ResizeObserver === 'undefined') {
      return;
    }

    const watcher = new ResizeObserver(() => {
      measureBeside(box);
    });

    watcher.observe(box);

    for (const child of box.children) {
      watcher.observe(child);
    }

    return () => {
      watcher.disconnect();
    };
  }, [containerRef]);
  const slides = useReducedMotionConfig() === true ? stillTransition : spring;

  const everyRow = totalRows ?? rows.length;
  const lastPage = Math.max(0, Math.ceil(everyRow / pageSize) - 1);
  const page = Math.min(givenPage ?? ownPage, lastPage);

  const setPage = (next: number) => {
    setOwnPage(next);
    onPageChange?.(next);
  };

  const holding = Math.min(shown, Math.max(rows.length, pageSize));

  const reachEnd = (box: HTMLElement) => {
    const isNearTheEnd = box.scrollHeight - box.scrollTop - box.clientHeight < NEAR_THE_END;

    if (onReachEnd !== undefined) {
      if (isNearTheEnd && hasMoreRows) {
        onReachEnd();
      }

      return;
    }

    if (!growsOnScroll || holding >= rows.length) {
      return;
    }

    if (isNearTheEnd) {
      setShown(holding + pageSize);
    }
  };

  useEffect(() => {
    const box = containerRef.current;

    if (onReachEnd !== undefined && box !== null && hasMoreRows) {
      reachEnd(box);
    }
  });

  const heldSorting: SortingState =
    onSortingChange === undefined
      ? sorting
      : givenSorting === null || givenSorting === undefined
        ? []
        : [{ id: givenSorting.id, desc: givenSorting.isDescending }];
  const heldFilters: ColumnFiltersState =
    onFiltersChange === undefined
      ? columnFilters
      : Object.entries(givenFilters ?? {}).map(([id, value]) => ({ id, value }));

  const table = useTable({
    features: dataTableFeatures,
    data: orderedRows,
    enableSorting: !isReordering,
    columns: isReordering ? [gripColumn, ...columns] : columns,
    manualPagination: totalRows !== undefined || onReachEnd !== undefined,
    manualSorting: onSortingChange !== undefined && !sortsHeldRows,
    manualFiltering: onFiltersChange !== undefined,
    ...(getRowId === undefined ? {} : { getRowId }),
    ...(getSubRows === undefined ? {} : { getSubRows }),
    ...(canOpen === undefined
      ? {}
      : { getRowCanExpand: (row: { original: Row }) => canOpen(row.original) }),
    paginateExpandedRows: false,
    autoResetExpanded: false,
    onExpandedChange: setExpanded,
    state: {
      sorting: heldSorting,
      columnFilters: heldFilters,
      expanded,
      pagination:
        onReachEnd !== undefined
          ? { pageIndex: 0, pageSize: Math.max(rows.length, 1) }
          : growsOnScroll
            ? { pageIndex: 0, pageSize: holding }
            : { pageIndex: page, pageSize },
    },
    autoResetPageIndex: false,
    onSortingChange: (next) => {
      const resolved = typeof next === 'function' ? next(heldSorting) : next;
      const [first] = resolved;

      setSorting(resolved);
      onSortingChange?.(first === undefined ? null : { id: first.id, isDescending: first.desc });
      setPage(0);
    },
    onColumnFiltersChange: (next) => {
      const resolved = typeof next === 'function' ? next(heldFilters) : next;

      setColumnFilters(resolved);

      for (const id of new Set([...heldFilters, ...resolved].map((one) => one.id))) {
        const value = resolved.find((one) => one.id === id)?.value;

        onFiltersChange?.(id, typeof value === 'string' ? value : undefined);
      }

      setPage(0);
    },
    onPaginationChange: (next) => {
      setPage(
        typeof next === 'function' ? next({ pageIndex: page, pageSize }).pageIndex : next.pageIndex,
      );
    },
  });

  const drawnRows = table.getRowModel().rows;
  const head = useRef<HTMLTableSectionElement | null>(null);
  const headHeight = head.current?.offsetHeight ?? 0;
  const virtualiser = useVirtualizer({
    count: isVirtual ? drawnRows.length : 0,
    getScrollElement: () => containerRef.current,
    estimateSize: () => ROW_GUESS,
    overscan: DRAWN_BEYOND,
    scrollMargin: head.current?.offsetHeight ?? 0,
    getItemKey: (at) => drawnRows[at]?.id ?? at,
  });
  const isMeasured = (virtualiser.scrollRect?.height ?? 0) > 0;
  const inView = isMeasured ? virtualiser.getVirtualItems() : [];
  const firstInView = inView[0];
  const lastInView = inView.at(-1);
  const roomAbove =
    firstInView === undefined ? 0 : firstInView.start - virtualiser.options.scrollMargin;
  const roomBelow =
    lastInView === undefined
      ? 0
      : virtualiser.getTotalSize() - (lastInView.end - virtualiser.options.scrollMargin);
  const rowsToDraw = !isVirtual
    ? drawnRows.map((row, at) => ({ row, at }))
    : isMeasured
      ? inView.flatMap((item) => {
          const row = drawnRows[item.index];

          return row === undefined ? [] : [{ row, at: item.index }];
        })
      : drawnRows.slice(0, DRAWN_BEFORE_MEASURED).map((row, at) => ({ row, at }));
  const spacer = (height: number, key: string) =>
    height <= 0 ? null : (
      <tr key={key} aria-hidden>
        <td
          colSpan={table.getAllLeafColumns().length}
          className="border-0 p-0"
          style={{ height }}
        />
      </tr>
    );
  const Presence = isVirtual ? Fragment : AnimatePresence;
  const presenceProps = isVirtual ? {} : { initial: false };

  const pageCount =
    totalRows === undefined
      ? table.getPageCount() + (hasMoreRows ? 1 : 0)
      : Math.max(1, Math.ceil(totalRows / pageSize));

  return (
    <div className={cn(TABLE_LOOKS.well, className)}>
      {toolbar === undefined ? null : (
        <div className="flex flex-wrap items-center justify-end gap-3 px-5 pb-4 pt-4">
          {toolbar}
        </div>
      )}

      <div
        ref={containerRef}
        onScroll={(event) => {
          reachEnd(event.currentTarget);
          measureBeside(event.currentTarget);
        }}
        {...(beside.isBefore ? { 'data-more-before': '' } : {})}
        {...(beside.isAfter ? { 'data-more-after': '' } : {})}
        style={{
          ...(room === null ? {} : { height: room }),
          ...(beside.isBefore || beside.isAfter || beside.isAbove || beside.isBelow
            ? {
                maskImage: [
                  `linear-gradient(to ${beside.isRtl ? 'left' : 'right'}, ${beside.isBefore ? 'transparent' : 'black'} 0, black ${(beside.isBefore ? SIDE_FADE : 0).toString()}px, black calc(100% - ${(beside.isAfter ? SIDE_FADE : 0).toString()}px), ${beside.isAfter ? 'transparent' : 'black'} 100%)`,
                  `linear-gradient(to bottom, black 0, black ${headHeight.toString()}px, ${beside.isAbove ? 'transparent' : 'black'} ${headHeight.toString()}px, black ${(headHeight + (beside.isAbove ? SIDE_FADE : 0)).toString()}px, black calc(100% - ${(beside.isBelow ? SIDE_FADE : 0).toString()}px), ${beside.isBelow ? 'transparent' : 'black'} 100%)`,
                ].join(', '),
                maskComposite: 'intersect',
              }
            : {}),
        }}
        className={cn(
          'valence-rail relative overflow-x-auto overflow-y-auto',
          HEIGHT_CLASSES[height],
        )}
      >
        <RowHighlight containerRef={containerRef} />

        <table className="w-full border-collapse text-sm" aria-label={label}>
          <thead ref={head}>
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                {group.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  const direction = header.column.getIsSorted();
                  const filterOptions = header.column.columnDef.meta?.filterOptions;
                  const filterValue = header.column.getFilterValue();

                  return (
                    <th
                      key={header.id}
                      scope="col"
                      className={cn(
                        'group/th sticky top-0 z-20 border-b border-[var(--surface-line)] px-3 py-2 text-start text-xs font-medium text-text-muted in-[.valence-card-face]:border-[var(--card-face-line)] sm:px-5',
                        TABLE_LOOKS.body,
                        'in-[.valence-card-face]:bg-[var(--card-face)] in-[.valence-card-face]:bg-none',
                        header.column.columnDef.meta?.shrinks === true ? SHRINKS : '',
                        header.column.columnDef.meta?.hasLineBefore === true ? LINE_BEFORE : '',
                        header.column.columnDef.meta?.hidesOnPhones === true ? 'max-sm:hidden' : '',
                        header.column.columnDef.meta?.showsOnlyWhenWide === true
                          ? 'max-xl:hidden'
                          : '',
                        header.column.columnDef.meta?.width ?? '',
                      )}
                    >
                      <div className="flex items-center gap-1">
                        {header.isPlaceholder ? null : canSort ? (
                          <Button
                            variant="subtle"
                            size="none"
                            onClick={header.column.getToggleSortingHandler()}
                            className={cn(
                              'inline-flex items-center gap-1.5 font-medium',
                              direction === false ? '' : 'text-text',
                            )}
                          >
                            <DrawnCell
                              draw={() =>
                                drawnBy(header.column.columnDef.header, header.getContext())
                              }
                            />

                            {direction === 'asc' ? (
                              <Icon of={ArrowUpIcon} size={12} />
                            ) : direction === 'desc' ? (
                              <Icon of={ArrowDownIcon} size={12} />
                            ) : (
                              <Icon
                                of={ChevronsUpDownIcon}
                                size={12}
                                className="opacity-0 transition-opacity group-hover/th:opacity-40 group-focus-within/th:opacity-40"
                              />
                            )}
                          </Button>
                        ) : (
                          <DrawnCell
                            draw={() =>
                              drawnBy(header.column.columnDef.header, header.getContext())
                            }
                          />
                        )}

                        {header.column.columnDef.meta?.info ?? null}

                        {filterOptions === undefined ? null : (
                          <OptionMenu
                            label={
                              header.column.columnDef.meta?.filterLabel ??
                              say('ui.dataTable.filterById', { id: header.column.id })
                            }
                            align="start"
                            trigger={
                              <Icon
                                of={FilterIcon}
                                size={13}
                                className={filterValue === undefined ? 'opacity-40' : 'text-text'}
                              />
                            }
                            groups={[
                              {
                                name: say('ui.dataTable.filter'),
                                options: [
                                  { id: 'all', label: say('common.all') },
                                  ...filterOptions,
                                ],
                                selectedId: typeof filterValue === 'string' ? filterValue : 'all',
                                onSelect: (id) => {
                                  header.column.setFilterValue(id === 'all' ? undefined : id);
                                },
                              },
                            ]}
                          />
                        )}
                      </div>
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>

          <Reorder.Group
            as="tbody"
            axis="y"
            values={orderedRows.map(idOf)}
            onReorder={(ids: string[]) => {
              if (isReordering) {
                setDragged({ from: givenOrder, ids });
              }
            }}
            className={cn('relative z-10', STRIPES)}
          >
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={table.getAllLeafColumns().length}
                  className="px-5 py-8 text-center font-body text-text-muted"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              <Presence {...presenceProps}>
                {isVirtual ? spacer(roomAbove, 'room-above') : null}
                {rowsToDraw.map(({ row, at: drawnAt }) => {
                  const cells = row
                    .getAllCells()
                    .map((cell) => (
                      <DrawnCell
                        key={cell.id}
                        draw={() => drawnBy(cell.column.columnDef.cell, cell.getContext())}
                      />
                    ));
                  const shrinks = row
                    .getAllCells()
                    .map((cell) => cell.column.columnDef.meta?.shrinks === true);
                  const lines = row
                    .getAllCells()
                    .map((cell) => cell.column.columnDef.meta?.hasLineBefore === true);
                  const fills = row
                    .getAllCells()
                    .map((cell) => cell.column.columnDef.meta?.fills === true);
                  const hides = row
                    .getAllCells()
                    .map((cell) => cell.column.columnDef.meta?.hidesOnPhones === true);
                  const wides = row
                    .getAllCells()
                    .map((cell) => cell.column.columnDef.meta?.showsOnlyWhenWide === true);

                  return row.depth === 0 ? (
                    <ReorderRow
                      key={row.id}
                      id={row.id}
                      isReordering={isReordering}
                      depth={row.depth}
                      {...(isVirtual
                        ? { index: drawnAt, measureRef: virtualiser.measureElement }
                        : {})}
                      onDragEnd={() => {
                        if (dragOrder !== null) {
                          onReorder?.(dragOrder);
                        }
                      }}
                      {...(onChooseRow === undefined && !expandsOnChoose
                        ? {}
                        : {
                            onClick: () => {
                              if (expandsOnChoose && row.getCanExpand()) {
                                row.toggleExpanded();

                                return;
                              }

                              onChooseRow?.(row.original);
                            },
                          })}
                      className={cn(
                        onChooseRow === undefined && !(expandsOnChoose && row.getCanExpand())
                          ? ''
                          : 'cursor-pointer',
                        isReordering ? 'relative cursor-grab active:cursor-grabbing' : '',
                      )}
                    >
                      {cells.map((drawn, at) => (
                        <td
                          key={drawn.key}
                          className={cn(
                            'px-3 py-2.5 align-middle sm:px-5',
                            shrinks[at] === true ? SHRINKS : '',
                            lines[at] === true ? LINE_BEFORE : '',
                            fills[at] === true ? FILLS : '',
                            hides[at] === true ? 'max-sm:hidden' : '',
                            wides[at] === true ? 'max-xl:hidden' : '',
                          )}
                        >
                          {drawn}
                        </td>
                      ))}
                    </ReorderRow>
                  ) : (
                    <motion.tr
                      key={row.id}
                      {...(isVirtual
                        ? { ref: virtualiser.measureElement, 'data-index': drawnAt }
                        : {})}
                      data-highlight={row.id}
                      data-depth={row.depth}
                      exit={{ opacity: 0 }}
                      transition={slides}
                      onClick={
                        onChooseRow === undefined
                          ? undefined
                          : () => {
                              if (expandsOnChoose && row.getCanExpand()) {
                                row.toggleExpanded();

                                return;
                              }

                              onChooseRow(row.original);
                            }
                      }
                      className={cn(onChooseRow === undefined ? '' : 'cursor-pointer')}
                    >
                      {cells.map((drawn, at) => (
                        <td
                          key={drawn.key}
                          className={cn(
                            'px-3 align-middle sm:px-5',
                            shrinks[at] === true ? SHRINKS : '',
                            lines[at] === true ? LINE_BEFORE : '',
                            fills[at] === true ? FILLS : '',
                            hides[at] === true ? 'max-sm:hidden' : '',
                            wides[at] === true ? 'max-xl:hidden' : '',
                          )}
                        >
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={slides}
                            className="overflow-hidden"
                          >
                            <div className="py-2">{drawn}</div>
                          </motion.div>
                        </td>
                      ))}
                    </motion.tr>
                  );
                })}
                {isVirtual ? spacer(roomBelow, 'room-below') : null}
              </Presence>
            )}
          </Reorder.Group>
        </table>
      </div>

      {isReordering ? (
        <p aria-live="polite" className="sr-only">
          {moved}
        </p>
      ) : null}

      <ScrollTrack targetRef={containerRef} className="px-3 py-2" />

      {onReachEnd !== undefined ? (
        totalRows === undefined || rows.length >= totalRows ? null : (
          <p
            className={cn(
              'border-t border-[var(--surface-line)] px-5 py-2.5 font-body text-xs text-text-muted',
              BAND,
            )}
          >
            {say('ui.dataTable.showingHoldingOfLengthScrollFor', {
              holding: rows.length.toLocaleString(),
              length: totalRows.toLocaleString(),
            })}
          </p>
        )
      ) : growsOnScroll ? (
        holding >= rows.length ? null : (
          <p
            className={cn(
              'border-t border-[var(--surface-line)] px-5 py-2.5 font-body text-xs text-text-muted',
              BAND,
            )}
          >
            {say('ui.dataTable.showingHoldingOfLengthScrollFor', {
              holding: holding.toString(),
              length: rows.length.toString(),
            })}
          </p>
        )
      ) : pageCount <= 1 ? null : (
        <div
          className={cn(
            'flex items-center justify-between gap-4 border-t border-[var(--surface-line)] py-1.5 pe-1.5 ps-5',
            BAND,
          )}
        >
          <p className="font-body text-xs text-text-muted">
            {hasMoreRows
              ? say('ui.dataTable.rowsFromTo', {
                  from: (page * pageSize + 1).toLocaleString(),
                  to: Math.min((page + 1) * pageSize, everyRow).toLocaleString(),
                })
              : say('ui.dataTable.rowsFromToOfCount', {
                  from: (page * pageSize + 1).toLocaleString(),
                  to: Math.min((page + 1) * pageSize, everyRow).toLocaleString(),
                  count: everyRow.toLocaleString(),
                })}
          </p>

          <div className="flex items-center gap-1.5">
            <Button
              variant="secondary"
              size="sm"
              isIconOnly
              label={say('common.previousPage')}
              disabled={page === 0}
              onClick={() => {
                setPage(Math.max(0, page - 1));
              }}
            >
              <Icon of={MoveLeftIcon} size={15} />
            </Button>

            <Button
              variant="secondary"
              size="sm"
              isIconOnly
              label={say('common.nextPage')}
              disabled={page >= pageCount - 1}
              onClick={() => {
                setPage(Math.min(pageCount - 1, page + 1));
              }}
            >
              <Icon of={MoveRightIcon} size={15} />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

DataTable.displayName = 'DataTable';

export { DataTable };
