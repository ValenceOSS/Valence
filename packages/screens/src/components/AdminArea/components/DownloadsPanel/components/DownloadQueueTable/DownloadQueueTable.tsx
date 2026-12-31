import { StateWithReason } from "@ValenceScreens/components/AdminArea/components/StateWithReason/StateWithReason";
import { DownloadProgress } from "@ValenceScreens/components/AdminArea/components/DownloadsPanel/components/DownloadProgress/DownloadProgress";
import { useMemo } from "react";
import type { ReactNode } from "react";
import {
  Bin as BinFilledIcon,
  FolderArrowRight as FolderArrowRightFilledIcon,
  Folders as FoldersFilledIcon,
  Pause as PauseFilledIcon,
  Play as PlayFilledIcon,
} from "@keyline-icons/react/fill";
import { GroupedMenu } from "@ValenceScreens/components/GroupedMenu/GroupedMenu";
import { Checkbox } from "@ValenceLabs/core/components/Checkbox/Checkbox";
import { FormattedNumber } from "@ValenceLabs/core/components/FormattedNumber/FormattedNumber";
import { DataTable } from "@ValenceLabs/core/components/DataTable/DataTable";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { Tooltip } from "@ValenceLabs/core/components/Tooltip/Tooltip";
import { FormattedBytes } from "@ValenceScreens/components/FormattedBytes/FormattedBytes";
import { Sentence } from "@ValenceScreens/components/Sentence/Sentence";
import { LIBRARY_KIND_NAMES } from "@ValenceScreens/components/AdminArea/LIBRARY_KIND_NAMES";
import { describeDownloadState } from "@ValenceScreens/components/AdminArea/components/DownloadsPanel/describeDownloadState";
import { IconTile } from "@ValenceScreens/components/IconTile/IconTile";
import { progressToneOf } from "@ValenceScreens/components/AdminArea/components/DownloadsPanel/progressToneOf";
import { speedsOf } from "@ValenceScreens/components/AdminArea/components/DownloadsPanel/speedsOf";
import { ReadoutLines } from "@ValenceScreens/components/AdminArea/components/DownloadsPanel/components/ReadoutLines/ReadoutLines";
import { PAUSABLE_STATES } from "@ValenceScreens/components/AdminArea/components/DownloadsPanel/PAUSABLE_STATES";
import { describeFinishTime } from "@ValenceScreens/components/AdminArea/components/DownloadsPanel/describeFinishTime";
import { describeTimeLeft } from "@ValenceScreens/components/AdminArea/components/DownloadsPanel/describeTimeLeft";
import type { DataTableColumn } from "@ValenceLabs/core/components/DataTable/DataTable.types";
import { LIBRARY_KINDS } from "@ValenceContracts/schemas/Library";
import { QUEUED_DOWNLOAD_STATES } from "@ValenceContracts/schemas/DownloadQueue";
import type { QueuedDownload, QueuedDownloadState } from "@ValenceContracts/schemas/DownloadQueue";
import type { DownloadQueueTableProps } from "@ValenceScreens/components/AdminArea/components/DownloadsPanel/components/DownloadQueueTable/DownloadQueueTable.types";
import { t } from "@ValenceI18n/t";

const STATE_NAMES: Readonly<Record<QueuedDownloadState, string>> = {
  queued: t("common.queued"),
  metadata: t("screens.downloadsPanel.describeDownloadState.fetchingMetadata"),
  downloading: t("common.downloading"),
  stalled: t("common.stalled"),
  paused: t("common.paused"),
  processing: t("screens.downloadsPanel.downloadQueueTable.states.processing"),
  done: t("common.done"),
  failed: t("common.failed"),
};

/**
 * Says how much of a download has arrived, in the size it is going to be.
 *
 * @param download - The download.
 * @returns Such as `2.1 GB of 4.6 GB`, or the size alone before anything has arrived, with the
 *   numbers rolling, and nothing while neither is known.
 */
const describeArrived = (download: QueuedDownload): ReactNode => {
  if (download.sizeBytes === null || download.sizeBytes === 0) {
    return download.doneBytes === null || download.doneBytes === 0 ? null : (
      <FormattedBytes bytes={download.doneBytes} />
    );
  }

  return download.doneBytes === null || download.state === "done" ? (
    <FormattedBytes bytes={download.sizeBytes} />
  ) : (
    <Sentence
      words="screens.downloadsPanel.downloadQueueTable.doneOfSize"
      fillings={{
        done: (
          <span className="text-text">
            <FormattedBytes bytes={download.doneBytes} />
          </span>
        ),
        size: <FormattedBytes bytes={download.sizeBytes} />,
      }}
    />
  );
};

/**
 * Every download Valence has sent, newest first, in one list that draws only the rows in view, set
 * out the way the libraries are: each starts with the tile of the type of library it is for, which
 * the list can be filtered by, with its name and where it went beneath. Then how it is doing, with
 * why a press away, how much has arrived, how fast it is going each way, how long is left, who it is
 * coming from, and what can be done to it — pausing, resuming and removing, one at a time or, where
 * they can be ticked, several at once.
 *
 * @param downloads - The downloads.
 * @param libraries - The libraries a film or series can be filed into.
 * @param busyId - The download being acted on, whose actions wait until it is done.
 * @param busyIds - Several being acted on at once, where a choice of them is.
 * @param chosen - The downloads ticked, where several can be chosen to act on together.
 * @param onChosenChange - Told which are ticked now; without it, nothing can be ticked.
 * @param toolbar - What sits above the table, such as what to do to the ones ticked.
 * @param onFile - Called to file a download into a library, or with no library to import a download
 *   a request fetched now.
 * @param onPause - Called to pause a download.
 * @param onResume - Called to resume one.
 * @param onRemove - Called to remove one.
 * @param fillsScreen - Whether it stands as tall as the room left below it, on a page that is
 *   otherwise this table, rather than a modest height inside a dialog.
 */
const DownloadQueueTable = ({
  downloads,
  libraries,
  busyId,
  busyIds,
  chosen,
  onChosenChange,
  toolbar,
  onFile,
  onPause,
  onResume,
  onRemove,
  fillsScreen = false,
}: DownloadQueueTableProps) => {
  const columns = useMemo<DataTableColumn<QueuedDownload>[]>(
    () => [
      ...(onChosenChange === undefined
        ? []
        : [
            {
              id: "chosen",
              header: ({ table }) => {
                const shown = table.getFilteredRowModel().rows.map((row) => row.original.id);
                const shownChosen = shown.filter((id) => chosen?.has(id) === true).length;

                return (
                  <Checkbox
                    label={t("screens.downloadsPanel.downloadQueueTable.chooseEveryDownload")}
                    hideLabel
                    checked={shown.length > 0 && shownChosen === shown.length}
                    indeterminate={shownChosen > 0 && shownChosen < shown.length}
                    onCheckedChange={(isChosen) => {
                      onChosenChange(isChosen ? new Set(shown) : new Set());
                    }}
                  />
                );
              },
              enableSorting: false,
              meta: { end: true },
              cell: ({ row }: { row: { original: QueuedDownload } }) => (
                <Checkbox
                  label={t("common.selectTitle", {
                    title: row.original.title,
                  })}
                  hideLabel
                  checked={chosen?.has(row.original.id) === true}
                  onCheckedChange={(isChosen) => {
                    const next = new Set(chosen);

                    if (isChosen) {
                      next.add(row.original.id);
                    } else {
                      next.delete(row.original.id);
                    }

                    onChosenChange(next);
                  }}
                />
              ),
            } satisfies DataTableColumn<QueuedDownload>,
          ]),
      {
        id: "title",
        header: t("common.release"),
        accessorFn: (download) => download.title,
        filterFn: (row, _columnId, filterValue) => row.original.libraryKind === filterValue,
        meta: {
          fills: true,
          filterLabel: t("screens.downloadsPanel.downloadQueueTable.filterByType"),
          filterOptions: LIBRARY_KINDS.filter((kind) =>
            downloads.some((download) => download.libraryKind === kind),
          ).map((kind) => ({ id: kind, label: LIBRARY_KIND_NAMES[kind].label })),
        },
        cell: ({ row }) => {
          const look = LIBRARY_KIND_NAMES[row.original.libraryKind];

          return (
            <span className="flex min-w-0 items-center gap-3">
              <IconTile of={look.icon} colour={look.colour} />
              <span className="flex min-w-0 flex-col gap-0.5">
                <Tooltip label={row.original.title}>
                  <span className="truncate font-medium text-text">
                    {row.original.title}
                    <span className="sr-only"> {look.label}</span>
                  </span>
                </Tooltip>

                <span className="truncate text-xs text-muted">
                  {[row.original.clientName, row.original.indexerName]
                    .filter((part) => part !== null)
                    .join(" · ")}
                </span>
              </span>
            </span>
          );
        },
      },
      {
        id: "state",
        header: t("common.status"),
        accessorFn: (download) => describeDownloadState(download).label,
        filterFn: (row, _columnId, filterValue) => row.original.state === filterValue,
        meta: {
          filterLabel: t("screens.downloadsPanel.downloadQueueTable.filterByState"),
          filterOptions: QUEUED_DOWNLOAD_STATES.filter((state) =>
            downloads.some((download) => download.state === state),
          ).map((state) => ({ id: state, label: STATE_NAMES[state] })),
        },
        cell: ({ row }) => {
          const state = describeDownloadState(row.original);

          return <StateWithReason state={state} />;
        },
      },
      {
        id: "progress",
        header: t("common.progress"),
        meta: { width: "w-px" },
        accessorFn: (download) => download.progress,
        cell: ({ row }) => {
          if (row.original.filing === "importing") {
            const placing = row.original.filingProgress;

            return (
              <DownloadProgress
                title={row.original.title}
                label={t("screens.downloadsPanel.downloadQueueTable.importProgressForTitle", {
                  title: row.original.title,
                })}
                progress={
                  placing === null
                    ? 0
                    : placing.totalBytes === 0
                      ? 1
                      : placing.doneBytes / placing.totalBytes
                }
                tone="primary"
                isMeasuring={placing === null}
              >
                {placing === null ? null : (
                  <Sentence
                    words="screens.downloadsPanel.downloadQueueTable.doneOfSize"
                    fillings={{
                      done: (
                        <span className="text-text">
                          <FormattedBytes bytes={placing.doneBytes} />
                        </span>
                      ),
                      size: <FormattedBytes bytes={placing.totalBytes} />,
                    }}
                  />
                )}
              </DownloadProgress>
            );
          }

          const arrived = describeArrived(row.original);

          return (
            <DownloadProgress
              title={row.original.title}
              progress={row.original.progress}
              tone={progressToneOf(describeDownloadState(row.original).tone)}
              isMeasuring={row.original.state === "metadata"}
              hasBar={row.original.state !== "failed"}
            >
              {arrived}
            </DownloadProgress>
          );
        },
      },
      {
        id: "speed",
        meta: { hidesOnPhones: true },
        header: t("common.speed"),
        accessorFn: (download) => download.downloadBytesPerSecond ?? -1,
        cell: ({ row }) => (
          <ReadoutLines
            lines={
              row.original.state === "done"
                ? []
                : speedsOf(row.original.downloadBytesPerSecond, row.original.uploadBytesPerSecond)
            }
          />
        ),
      },
      {
        id: "finishes",
        meta: { hidesOnPhones: true },
        header: t("screens.downloadsPanel.downloadQueueTable.finishes"),
        accessorFn: (download) => download.secondsLeft ?? Number.MAX_SAFE_INTEGER,
        cell: ({ row }) =>
          row.original.secondsLeft === null || row.original.state === "done" ? (
            <span className="text-sm text-muted">—</span>
          ) : (
            <ReadoutLines
              lines={[
                <Sentence
                  key="left"
                  words="common.durationLeft"
                  fillings={{ timeLeft: describeTimeLeft(row.original.secondsLeft) }}
                />,
                <span key="at" className="tabular-nums">
                  {describeFinishTime(row.original.secondsLeft, Date.now())}
                </span>,
              ]}
            />
          ),
      },
      {
        id: "peers",
        meta: { hidesOnPhones: true },
        header: t("common.peers"),
        accessorFn: (download) => download.seeds ?? -1,
        cell: ({ row }) => (
          <ReadoutLines
            lines={
              row.original.seeds === null && row.original.peers === null
                ? []
                : [
                    <FormattedNumber
                      key="seeding"
                      value={row.original.seeds ?? 0}
                      suffix=" seeding"
                    />,
                    <FormattedNumber
                      key="fetching"
                      value={row.original.peers ?? 0}
                      suffix=" fetching"
                    />,
                  ]
            }
          />
        ),
      },
      {
        id: "act",
        header: "",
        enableSorting: false,
        cell: ({ row }) =>
          busyId === row.original.id || busyIds?.has(row.original.id) === true ? (
            <span className="flex justify-end">
              <Spinner
                size="sm"
                label={t("common.workingOnTitle", { title: row.original.title })}
              />
            </span>
          ) : (
            <span className="flex justify-end">
              <GroupedMenu
                variant="ghost"
                size="sm"
                label={t("common.actionsForTitle", { title: row.original.title })}
                groups={[
                  {
                    items: [
                      ...(row.original.canPause && PAUSABLE_STATES.has(row.original.state)
                        ? [
                            {
                              id: "pause",
                              label: t("common.pause"),
                              icon: PauseFilledIcon,
                              onChoose: () => {
                                onPause(row.original);
                              },
                            },
                          ]
                        : []),
                      ...(row.original.canPause && row.original.state === "paused"
                        ? [
                            {
                              id: "resume",
                              label: t("common.resume"),
                              icon: PlayFilledIcon,
                              onChoose: () => {
                                onResume(row.original);
                              },
                            },
                          ]
                        : []),
                      {
                        id: "remove",
                        label: t("common.forget"),
                        icon: BinFilledIcon,
                        isDestructive: true,
                        onChoose: () => {
                          onRemove(row.original);
                        },
                      },
                    ],
                  },
                  {
                    items: row.original.isForRequest
                      ? row.original.state === "done" &&
                        row.original.filedInto === null &&
                        row.original.filing !== "importing"
                        ? [
                            {
                              id: "import-now",
                              label: t("screens.downloadsPanel.downloadQueueTable.importNow"),
                              detail: t(
                                "screens.downloadsPanel.downloadQueueTable.withoutWaitingForTheNextTry",
                              ),
                              icon: FolderArrowRightFilledIcon,
                              onChoose: () => {
                                onFile(row.original);
                              },
                            },
                          ]
                        : []
                      : libraries
                          .filter((library) => library.kind === row.original.libraryKind)
                          .map((library) => ({
                            id: `file-${library.id}`,
                            label: t("screens.downloadsPanel.downloadQueueTable.fileIntoName", {
                              name: library.name,
                            }),
                            detail:
                              row.original.state !== "done"
                                ? t("screens.downloadsPanel.downloadQueueTable.onceItHasDownloaded")
                                : row.original.filedInto === null
                                  ? t(
                                      "screens.downloadsPanel.downloadQueueTable.nowNamedFromTheRelease",
                                    )
                                  : t(
                                      "screens.downloadsPanel.downloadQueueTable.againBesideWhatWasFiledBefore",
                                    ),
                            icon: FoldersFilledIcon,
                            onChoose: () => {
                              onFile(row.original, library.id);
                            },
                          })),
                  },
                ]}
              />
            </span>
          ),
      },
    ],
    [
      busyId,
      busyIds,
      chosen,
      downloads,
      libraries,
      onChosenChange,
      onFile,
      onPause,
      onResume,
      onRemove,
    ],
  );

  return (
    <DataTable
      height={fillsScreen ? "fill" : "compact"}
      label={t("common.downloads")}
      columns={columns.filter(
        (column) =>
          column.id !== "peers" ||
          downloads.some((download) => download.seeds !== null || download.peers !== null),
      )}
      rows={[...downloads]}
      getRowId={(download) => download.id}
      virtual
      pageSize={Math.max(downloads.length, 1)}
      {...(toolbar === undefined ? {} : { toolbar })}
      empty={t("screens.downloadsPanel.downloadQueueTable.nothingHasBeenSentToA")}
    />
  );
};

DownloadQueueTable.displayName = "DownloadQueueTable";

export { DownloadQueueTable };
