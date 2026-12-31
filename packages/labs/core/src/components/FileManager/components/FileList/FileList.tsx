import { useLayoutEffect, useMemo, useRef } from "react";
import { MoreHorizontal } from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { ButtonMenu } from "@ValenceLabs/core/components/ButtonMenu/ButtonMenu";
import { DataTable } from "@ValenceLabs/core/components/DataTable/DataTable";
import { TruncatedText } from "@ValenceLabs/core/components/TruncatedText/TruncatedText";
import type { DataTableColumn } from "@ValenceLabs/core/components/DataTable/DataTable.types";
import { FileGlyph } from "@ValenceLabs/core/components/FileManager/components/FileGlyph/FileGlyph";
import type { FileEntry } from "@ValenceLabs/core/components/FileManager/FileManager.types";
import type { FileListProps } from "@ValenceLabs/core/components/FileManager/components/FileList/FileList.types";

/** A folder as a table, a row an entry, under headings that sort by name, size or when it changed, with each entry's menu at the end of its row. */
const FileList = ({
  label,
  entries,
  labels,
  entryProps,
  menuOf,
  columns,
  sort,
  onSortChange,
}: FileListProps) => {
  const latest = useRef({ columns, menuOf, labels });

  useLayoutEffect(() => {
    latest.current = { columns, menuOf, labels };
  });

  const shape = columns
    .map((column) => `${column.id}:${column.header}:${String(column.sortValue !== undefined)}`)
    .join("|");
  const hasMenu = menuOf !== undefined;
  const heads = useMemo(
    () => ({
      name: labels.name,
      size: labels.size,
      changed: labels.changed,
      actions: labels.actions,
    }),
    [labels.name, labels.size, labels.changed, labels.actions],
  );

  const tableColumns = useMemo<DataTableColumn<FileEntry>[]>(
    () => [
      {
        id: "name",
        header: heads.name,
        accessorFn: (entry) => entry.name,
        meta: { fills: true },
        cell: ({ row }) => (
          <span className="flex min-w-0 items-center gap-2.5">
            <FileGlyph entry={row.original} />
            <TruncatedText text={row.original.name} keepEnd={10} className="text-text" />
            {row.original.note === undefined ? null : (
              <span className="flex min-w-0 shrink items-center">{row.original.note}</span>
            )}
          </span>
        ),
      },
      ...latest.current.columns.map((column): DataTableColumn<FileEntry> => ({
        id: column.id,
        header: column.header,
        enableSorting: column.sortValue !== undefined,
        ...(column.sortValue === undefined
          ? {}
          : {
              accessorFn: (entry: FileEntry) =>
                latest.current.columns.find((one) => one.id === column.id)?.sortValue?.(entry) ??
                "",
            }),
        meta: { hidesOnPhones: true },
        ...(column.size === undefined ? {} : { size: column.size }),
        cell: ({ row }) =>
          latest.current.columns.find((one) => one.id === column.id)?.cell(row.original) ?? null,
      })),
      {
        id: "size",
        header: heads.size,
        accessorFn: (entry) => entry.sizeBytes ?? -1,
        sortDescFirst: false,
        size: 104,
        meta: { hidesOnPhones: true },
        cell: ({ row }) => (
          <span className="text-muted tabular-nums">{row.original.size ?? "—"}</span>
        ),
      },
      {
        id: "changed",
        header: heads.changed,
        accessorFn: (entry) => entry.changedAt ?? -1,
        sortDescFirst: false,
        size: 128,
        meta: { hidesOnPhones: true },
        cell: ({ row }) => (
          <span className="text-muted tabular-nums">{row.original.changed ?? "—"}</span>
        ),
      },
      ...(hasMenu
        ? [
            {
              id: "actions",
              header: heads.actions,
              size: 96,
              enableSorting: false,
              meta: { end: true },
              cell: ({ row }) => (
                <Button
                  variant="ghost"
                  size="xs"
                  icon={MoreHorizontal}
                  label={latest.current.labels.actionsFor(row.original.name)}
                  onDoubleClick={(event) => {
                    event.stopPropagation();
                  }}
                >
                  <ButtonMenu align="end">{latest.current.menuOf?.(row.original)}</ButtonMenu>
                </Button>
              ),
            } satisfies DataTableColumn<FileEntry>,
          ]
        : []),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the extra columns are read through `latest`, so the table is rebuilt only when their shape changes, which keeps an open row menu open as the folder updates.
    [heads, hasMenu, shape],
  );

  return (
    <DataTable
      label={label}
      columns={tableColumns}
      rows={[...entries]}
      getRowId={(entry) => entry.id}
      look="flush"
      className="min-h-0 flex-1 [--frame-r:1px] [--r:1px] [&_[data-height=fill]]:max-h-none [&_[data-height=fill]]:flex-1"
      height="fill"
      virtual
      sorting={{ id: sort.by, descending: sort.descending }}
      onSortingChange={(next) => {
        onSortChange(
          next === null
            ? { by: "name", descending: false }
            : { by: next.id, descending: next.descending },
        );
      }}
      rowProps={(entry) => {
        const props = entryProps(entry);

        return {
          "data-entry": props["data-entry"],
          "data-drop": props["data-drop"],
          tabIndex: props.tabIndex,
          selected: props.pressed === true,
          "aria-selected": props.pressed === true,
          "aria-disabled": props.disabled === true || undefined,
          draggable: props.draggable,
          onClick: props.onClick,
          onDoubleClick: props.onDoubleClick,
          onFocus: props.onFocus,
          onDragStart: props.onDragStart,
          onDragEnd: props.onDragEnd,
          onDragOver: props.onDragOver,
          onDragLeave: props.onDragLeave,
          onDrop: props.onDrop,
        };
      }}
    />
  );
};

FileList.displayName = "FileList";

export { FileList };
