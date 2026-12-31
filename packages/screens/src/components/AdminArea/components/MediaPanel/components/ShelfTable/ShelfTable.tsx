import {
  EyeOff as EyeOffFilledIcon,
  Pen as PenFilledIcon,
  RefreshCw as RefreshCwFilledIcon,
  Search as SearchFilledIcon,
} from "@keyline-icons/react/fill";
import { useLayoutEffect, useMemo, useRef } from "react";
import { GroupedMenu } from "@ValenceScreens/components/GroupedMenu/GroupedMenu";
import { DataTable } from "@ValenceLabs/core/components/DataTable/DataTable";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { formatBytes } from "@ValenceCore/functions/formatBytes";
import { FolderLink } from "@ValenceScreens/components/FolderLink/FolderLink";
import { RowFoldButton } from "@ValenceScreens/components/AdminArea/components/RowFoldButton/RowFoldButton";
import { MediaPoster } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/MediaPoster/MediaPoster";
import type { DataTableColumn } from "@ValenceLabs/core/components/DataTable/DataTable.types";
import type { ShelfItem } from "@ValenceScreens/components/AdminArea/components/MediaPanel/ShelfItem.types";
import type { ShelfTableProps } from "./ShelfTable.types";
import { t } from "@ValenceI18n/t";

/**
 * A library of albums or books as the media panel lists it: each with its cover, its name and year,
 * marked where it is something a scan could not read rather than something on the shelf, and an
 * audiobook with whether it is matched to a recording, needs a look, or is unmatched,
 * a line about it, where it is on the disk, its size where it has one, when it arrived, and a way to correct what it was
 * matched to. An album opens to show its tracks as a series opens to its episodes, numbered and
 * without their covers. Files a scan could not read are kept together by folder, a folder opening
 * to show each file and why, and any of them can be read again. An album, a book or an unread file
 * can be left out of the library.
 *
 * @param label - What the table lists, read out to anybody who cannot see it.
 * @param items - What is on the shelf.
 * @param toolbar - What sits above the table.
 * @param emptyMessage - What to say when nothing is listed.
 * @param onOpenFolder - Called with a folder to open in Files, where the file manager is offered.
 * @param onReadAgain - Called with the files to read again, from a row that could not be read.
 * @param onOpen - Told when a row is opened, for what it holds to be fetched.
 * @param onLeaveOut - Asked to leave a row out of the library.
 */
const ShelfTable = ({
  label,
  items,
  toolbar,
  emptyMessage,
  onOpenFolder,
  onReadAgain,
  onOpen,
  onLeaveOut,
}: ShelfTableProps) => {
  const latest = useRef({ onOpenFolder, onReadAgain, onOpen, onLeaveOut });

  useLayoutEffect(() => {
    latest.current = { onOpenFolder, onReadAgain, onOpen, onLeaveOut };
  });

  const canOpenFolder = onOpenFolder !== undefined;
  const canReadAgain = onReadAgain !== undefined;
  const canLeaveOut = onLeaveOut !== undefined;
  const columns = useMemo<DataTableColumn<ShelfItem>[]>(
    () => [
      {
        id: "title",
        meta: { fills: true },
        header: t("common.title"),
        accessorFn: (item) => item.name,
        cell: ({ row }) =>
          row.depth > 0 ? (
            <span className="flex min-w-0 items-center gap-3 ps-9">
              {row.original.number === undefined ? null : (
                <span className="w-10 shrink-0 text-xs tabular-nums text-muted">
                  {row.original.number}
                </span>
              )}
              <span className="flex min-w-0 flex-col gap-0.5">
                <span
                  className={
                    row.original.unreadable === undefined
                      ? "truncate text-sm text-text"
                      : "truncate text-sm text-muted"
                  }
                >
                  {row.original.name}
                </span>
                <span className="text-xs text-muted [overflow-wrap:anywhere]">
                  {row.original.detail}
                </span>
              </span>
            </span>
          ) : (
            <span className="flex min-w-0 items-center gap-3 py-2">
              {row.getCanExpand() ? (
                <RowFoldButton
                  label={
                    row.original.childrenAre === "tracks"
                      ? t(
                          row.getIsExpanded()
                            ? "screens.adminArea.mediaPanel.hideTheTracksOfName"
                            : "screens.adminArea.mediaPanel.showTheTracksOfName",
                          { name: row.original.name },
                        )
                      : t(
                          row.getIsExpanded()
                            ? "screens.adminArea.mediaPanel.hideTheFilesInName"
                            : "screens.adminArea.mediaPanel.showTheFilesInName",
                          { name: row.original.name },
                        )
                  }
                  isOpen={row.getIsExpanded()}
                  onToggle={() => {
                    if (!row.getIsExpanded()) {
                      latest.current.onOpen?.(row.original);
                    }

                    row.toggleExpanded();
                  }}
                />
              ) : null}
              <MediaPoster src={row.original.cover} isSquare={row.original.isSquare} />

              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="flex min-w-0 items-baseline gap-2">
                  <span
                    className={
                      row.original.unreadable === undefined
                        ? "truncate font-medium text-text"
                        : "truncate font-medium text-muted"
                    }
                  >
                    {row.original.name}
                  </span>
                  {row.original.year === null ? null : (
                    <span className="shrink-0 text-xs tabular-nums text-muted">
                      {row.original.year}
                    </span>
                  )}
                </span>

                {row.original.unreadable === undefined ? (
                  <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted">
                    <span className="max-w-[50%] shrink-0 truncate">{row.original.detail}</span>
                    {row.original.place === null || !canOpenFolder ? null : (
                      <>
                        <span aria-hidden="true">·</span>
                        <FolderLink
                          shown={row.original.place.shown}
                          folder={row.original.place.folder}
                          onOpen={(folder) => {
                            latest.current.onOpenFolder?.(folder);
                          }}
                        />
                      </>
                    )}
                  </span>
                ) : (
                  <>
                    <span className="text-xs text-muted [overflow-wrap:anywhere]">
                      {row.original.detail}
                    </span>
                    {row.original.place === null || !canOpenFolder ? null : (
                      <FolderLink
                        shown={row.original.place.shown}
                        folder={row.original.place.folder}
                        onOpen={(folder) => {
                          latest.current.onOpenFolder?.(folder);
                        }}
                      />
                    )}
                  </>
                )}
              </span>
            </span>
          ),
      },
      {
        id: "status",
        header: t("common.status"),
        enableSorting: false,
        meta: { hidesOnPhones: true },
        cell: ({ row }) =>
          row.depth > 0 ? null : row.original.unreadable !== undefined ? (
            <Badge size="sm" tone="error">
              {t("screens.adminArea.mediaPanel.couldNotBeRead")}
            </Badge>
          ) : row.original.match === undefined ? null : row.original.match === "matched" ? (
            <Badge size="sm" tone="success">
              {t("screens.importWizard.importReportView.matched")}
            </Badge>
          ) : row.original.match === "review" ? (
            <Badge size="sm" tone="warning">
              {t("screens.adminArea.quickMatch.needsALook")}
            </Badge>
          ) : (
            <Badge size="sm" tone="quiet">
              {t("screens.adminArea.mediaPanel.unmatched")}
            </Badge>
          ),
      },
      {
        id: "size",
        header: t("common.size"),
        accessorFn: (item) => item.sizeBytes ?? 0,
        cell: ({ row }) => (
          <span className="whitespace-nowrap tabular-nums text-muted">
            {row.original.sizeBytes === null ? "—" : formatBytes(row.original.sizeBytes)}
          </span>
        ),
      },
      {
        id: "added",
        meta: { hidesOnPhones: true },
        header: t("common.added"),
        accessorFn: (item) => item.addedAt,
        cell: ({ row }) => (
          <span className="whitespace-nowrap tabular-nums text-muted">
            {row.original.unreadable === undefined
              ? new Date(row.original.addedAt).toLocaleDateString(undefined, {
                  dateStyle: "medium",
                })
              : t("screens.adminArea.mediaPanel.failedWhen", {
                  when: new Date(row.original.addedAt).toLocaleDateString(undefined, {
                    dateStyle: "medium",
                  }),
                })}
          </span>
        ),
      },
      {
        id: "act",
        header: "",
        enableSorting: false,
        cell: ({ row }) => {
          const correct = row.original.onCorrect;
          const again = row.original.readAgain;
          const items = [
            ...(correct === null
              ? []
              : [
                  {
                    id: "wrong-match",
                    label: t("common.wrongMatch"),
                    icon: SearchFilledIcon,
                    onChoose: correct,
                  },
                ]),
            ...(row.original.onEditChapters === undefined
              ? []
              : [
                  {
                    id: "chapter-titles",
                    label: t("screens.adminArea.chapterTitles.editTitles"),
                    icon: PenFilledIcon,
                    onChoose: row.original.onEditChapters,
                  },
                ]),
            ...(again === undefined || !canReadAgain
              ? []
              : [
                  {
                    id: "read-again",
                    label: t("common.readAgain"),
                    icon: RefreshCwFilledIcon,
                    onChoose: () => {
                      latest.current.onReadAgain?.(again);
                    },
                  },
                ]),
            ...(row.original.leaveOut === undefined || !canLeaveOut
              ? []
              : [
                  {
                    id: "leave-out",
                    label: t("common.leaveOutOfTheLibrary"),
                    icon: EyeOffFilledIcon,
                    onChoose: () => {
                      latest.current.onLeaveOut?.(row.original);
                    },
                  },
                ]),
          ];

          return items.length === 0 ? null : (
            <span className="flex justify-end">
              <GroupedMenu
                label={t("common.actionsForName", { name: row.original.name })}
                groups={[{ items }]}
              />
            </span>
          );
        },
      },
    ],
    [canOpenFolder, canReadAgain, canLeaveOut],
  );

  return (
    <DataTable
      label={label}
      columns={columns}
      rows={items}
      getRowId={(item) => item.id}
      getSubRows={(item) => item.children}
      pageSize={25}
      look="flush"
      height="fill"
      className="min-h-0 flex-1 [&_[data-height=fill]]:max-h-none [&_[data-height=fill]]:flex-1"
      {...(toolbar === undefined ? {} : { toolbar })}
      empty={emptyMessage}
    />
  );
};

ShelfTable.displayName = "ShelfTable";

export { ShelfTable };
