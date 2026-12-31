import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { failed } from "@ValenceLabs/core/components/Toast/failed";
import { groupedMenuColumn } from "@ValenceScreens/components/GroupedMenu/groupedMenuColumn";
import { isVideoKind } from "@ValenceContracts/functions/isVideoKind";
import { tellOutcome } from "@ValenceScreens/admin/tellOutcome";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import {
  Bin as BinFilledIcon,
  FileArrowUp as FileArrowUpFilledIcon,
  Images as ImagesFilledIcon,
  Info as InfoIcon,
  Plus as PlusFilledIcon,
  RefreshCw as RefreshCwFilledIcon,
  RotateCw as RotateCwFilledIcon,
  Settings as SettingsFilledIcon,
} from "@keyline-icons/react/fill";
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { linkingQueries } from "@ValenceClient/query/linkingQueries";
import { useSyncLinkedServer } from "@ValenceScreens/admin/useSyncLinkedServer";
import { TableSection } from "@ValenceScreens/components/AdminArea/components/TableSection/TableSection";
import { UploadMediaDialog } from "@ValenceScreens/components/AdminArea/components/UploadMediaDialog/UploadMediaDialog";
import { AdminSetupGuide } from "@ValenceScreens/components/AdminArea/components/AdminSetupGuide/AdminSetupGuide";
import { GroupedMenu } from "@ValenceScreens/components/GroupedMenu/GroupedMenu";
import { AlertDialog } from "@ValenceLabs/core/components/AlertDialog/AlertDialog";
import { deleteLibrary } from "@ValenceClient/library/fetchLibrary";
import { formatBytes } from "@ValenceCore/functions/formatBytes";
import { describeItemCount } from "@ValenceScreens/components/AdminArea/components/LibrariesPanel/describeItemCount";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { DataTable } from "@ValenceLabs/core/components/DataTable/DataTable";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { cn } from "@ValenceLabs/core/functions/cn";
import { describeScanResult } from "@ValenceClient/admin/describeScanResult";
import { AddLibraryDialog } from "@ValenceScreens/components/AddLibraryDialog/AddLibraryDialog";
import { LibrarySettingsDialog } from "@ValenceScreens/components/AdminArea/components/LibrarySettingsDialog/LibrarySettingsDialog";
import { RunningWorkDialog } from "@ValenceScreens/components/AdminArea/components/RunningWorkDialog/RunningWorkDialog";
import { describeScanKind } from "@ValenceScreens/components/AdminArea/describeScanKind";
import { describeSince } from "@ValenceScreens/components/AdminArea/describeSince";
import { libraryLookOf } from "@ValenceScreens/components/AdminArea/libraryLookOf";
import type { DataTableColumn } from "@ValenceLabs/core/components/DataTable/DataTable.types";
import type { Library } from "@ValenceContracts/schemas/Library";
import type {
  LibrariesPanelProps,
  LibraryRow,
} from "@ValenceScreens/components/AdminArea/components/LibrariesPanel/LibrariesPanel.types";
import { PanelCardMenu } from "@ValenceScreens/components/PanelCardMenu/PanelCardMenu";
import { PanelCardAction } from "@ValenceScreens/components/PanelCardAction/PanelCardAction";
import { Card } from "@ValenceLabs/core/components/Card/Card";
import { FolderLink } from "@ValenceScreens/components/FolderLink/FolderLink";
import { readingOf } from "@ValenceScreens/components/AdminArea/readingOf";
import { workOf } from "@ValenceScreens/components/AdminArea/workOf";
import { STATUS_LOOK } from "@ValenceClient/status/STATUS_LOOK";
import { STATUS_BADGE_TONES } from "@ValenceScreens/requests/STATUS_BADGE_TONES";
import { LIBRARY_KIND_NAMES } from "@ValenceScreens/components/AdminArea/LIBRARY_KIND_NAMES";
import { t } from "@ValenceI18n/t";
import { useAdminCommand } from "@ValenceScreens/admin/useAdminCommand";

/**
 * The folders Valence reads and what it is doing to them: adding one, scanning one or all of them,
 * rebuilding from nothing, regenerating previews, and each library's own settings. Progress is shown
 * against the library it belongs to rather than in one list, since which library is being worked on
 * is usually the thing worth knowing. Libraries a linked server shares sit in a table of their own,
 * saying which server they come from and offering only to read them again, since their files and
 * settings are that server's to change.
 *
 * @param isUnreachable - Whether the service is not answering.
 * @param isReading - Whether the libraries are still being read for the first time, so none is
 *   said to be missing before they arrive.
 * @param libraries - The libraries configured.
 * @param progress - What is running now, by library.
 * @param working - What the queue is working on, for showing what a library's work is made of.
 * @param isScanningAll - Whether a scan of every library is under way.
 * @param isResettingAll - Whether a rebuild of every library is under way.
 * @param onScan - Called with the library to scan, and whether to re-probe every file.
 * @param onScanAll - Called to scan every library.
 * @param onResetAll - Called to rebuild every library from nothing.
 * @param onRegeneratePreviews - Called with the library whose previews are to be remade.
 * @param onLibraryCreated - Called with a library that has just been added.
 * @param onLibraryUpdated - Called with a library whose settings have changed.
 * @param onLibraryDeleted - Told a library has been deleted, so the list can let it go.
 * @param onOpenFolder - Called with a library's folder to open it in Files.
 * @param hasCatalogueKey - Whether a metadata catalogue key has been saved, for the setup guide.
 * @param isSetupHidden - Whether the setup guide has been put away, which is also the default, so
 *   that only a page told to offer it does.
 * @param onOpenSettings - Told to open the settings, where the catalogue key goes.
 * @param onHideSetup - Told to put the setup guide away.
 */
const LibrariesPanel = ({
  isUnreachable = false,
  isReading = false,
  libraries,
  profiles = [],
  arrApps = [],
  progress,
  working,
  isScanningAll,
  isResettingAll,
  onScan,
  onScanAll,
  onResetAll,
  onRegeneratePreviews,
  onLibraryCreated,
  onLibraryUpdated,
  onLibraryDeleted,
  onOpenFolder,
  hasCatalogueKey = true,
  isSetupHidden = true,
  onOpenSettings,
  onHideSetup,
}: LibrariesPanelProps) => {
  const faces = useQuery(linkingQueries.faces());
  const { syncing, sync } = useSyncLinkedServer();
  const [isAdding, setIsAdding] = useState(false);

  useAdminCommand("addLibrary", () => {
    setIsAdding(true);
  });
  const [isConfirmingReset, setIsConfirmingReset] = useState(false);
  const [settingsLibraryId, setSettingsLibraryId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Library | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [rereading, setRereading] = useState<Library | null>(null);
  const [watching, setWatching] = useState<Library | null>(null);
  const [uploadingTo, setUploadingTo] = useState<Library | null>(null);

  const latest = useRef({ onScan, onRegeneratePreviews, onOpenFolder, sync });

  useLayoutEffect(() => {
    latest.current = { onScan, onRegeneratePreviews, onOpenFolder, sync };
  });

  const watchedWork = watching === null ? [] : workOf(progress, watching.id);

  const isBusy =
    libraries.length === 0 ||
    libraries.some((entry) => readingOf(progress, entry.id) !== undefined);

  const columns = useMemo<DataTableColumn<LibraryRow>[]>(
    () => [
      {
        id: "name",
        header: t("common.library"),
        accessorFn: (library) => library.name,
        meta: { fills: true },
        cell: ({ row }) => {
          const look = libraryLookOf(row.original.kind, row.original.flavour);

          return (
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="truncate font-medium text-text">{row.original.name}</span>
              <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted">
                <span className="flex shrink-0 items-center gap-1">
                  <Icon of={look.icon} size={14} />
                  {row.original.flavour ?? look.label}
                </span>
                <span aria-hidden="true">·</span>
                <FolderLink
                  shown={row.original.path}
                  folder={row.original.path}
                  onOpen={(path) => {
                    latest.current.onOpenFolder(path);
                  }}
                />
              </span>
            </span>
          );
        },
      },
      {
        id: "items",
        header: t("common.items"),
        accessorFn: (library) => library.itemCount,
        cell: ({ row }) => (
          <span className="whitespace-nowrap tabular-nums text-muted">
            {describeItemCount(row.original.kind, row.original.itemCount)}
          </span>
        ),
      },
      {
        id: "size",
        header: t("common.size"),
        meta: { hidesOnPhones: true },
        accessorFn: (library) => library.sizeBytes ?? -1,
        cell: ({ row }) => (
          <span className="whitespace-nowrap tabular-nums text-muted">
            {row.original.sizeBytes === undefined ? "—" : formatBytes(row.original.sizeBytes)}
          </span>
        ),
      },
      {
        id: "scanned",
        header: t("screens.adminArea.librariesPanel.lastRead"),
        accessorFn: (library) => library.lastScannedAt ?? "",
        cell: ({ row }) => (
          <div className="flex flex-col gap-0.5">
            <span className="whitespace-nowrap text-xs text-muted">
              {describeSince(row.original.lastScannedAt, Date.now())}
            </span>

            {row.original.lastScan === undefined ? null : (
              <span
                className={cn(
                  "whitespace-nowrap text-xs",
                  row.original.lastScan.failed === 0 ? "text-muted" : "text-error",
                )}
              >
                {describeScanResult(row.original.lastScan)}
              </span>
            )}
          </div>
        ),
      },
      {
        id: "state",
        header: t("common.status"),
        enableSorting: false,
        cell: ({ row }) => {
          const busy = row.original.work;

          if (busy.length === 0) {
            return (
              <Badge size="sm" tone="success">
                {t("common.upToDate")}
              </Badge>
            );
          }

          return (
            <span className="flex items-center gap-1.5">
              <Badge size="sm" tone={STATUS_BADGE_TONES[STATUS_LOOK.working.tone]}>
                {row.original.reading === undefined
                  ? STATUS_LOOK.working.label
                  : t("common.reading")}
              </Badge>

              <Button
                variant="subtle"
                size="xs"
                label={t("screens.adminArea.librariesPanel.whatNameIsDoing", {
                  name: row.original.name,
                })}
                onClick={() => {
                  setWatching(row.original);
                }}
                icon={InfoIcon}
              ></Button>
            </span>
          );
        },
      },
      {
        id: "scan",
        header: "",
        enableSorting: false,
        meta: { end: true, hidesOnPhones: true },
        cell: ({ row }) => (
          <Button
            variant="ghost"
            size="sm"
            aria-label={t("common.scanForChanges")}
            disabled={row.original.reading !== undefined}
            onClick={() => {
              latest.current.onScan(row.original.id);
            }}
          >
            {t("screens.adminArea.overviewPanel.diskUsageCard.rescan")}
            <Icon of={RefreshCwFilledIcon} size={14} />
          </Button>
        ),
      },
      groupedMenuColumn(
        (item) => item.name,
        (item) => [
          {
            items: [
              {
                id: "scan",
                label: t("common.scanForChanges"),
                icon: RefreshCwFilledIcon,
                isDisabled: item.reading !== undefined,
                onChoose: () => {
                  latest.current.onScan(item.id);
                },
              },
              {
                id: "upload",
                label: t("common.uploadMedia"),
                icon: FileArrowUpFilledIcon,
                onChoose: () => {
                  setUploadingTo(item);
                },
              },
              {
                id: "reread",
                label: t("screens.adminArea.librariesPanel.readEveryFileAgain"),
                icon: RotateCwFilledIcon,
                isDisabled: item.reading !== undefined,
                onChoose: () => {
                  setRereading(item);
                },
              },
              ...(isVideoKind(item.kind)
                ? [
                    {
                      id: "previews",
                      label: t("common.generateMissingPreviews"),
                      icon: ImagesFilledIcon,
                      isDisabled: item.reading !== undefined,
                      onChoose: () => {
                        latest.current.onRegeneratePreviews(item.id);
                      },
                    },
                  ]
                : []),
            ],
          },
          {
            items: [
              {
                id: "settings",
                label: t("screens.adminArea.librariesPanel.librarySettings"),
                icon: SettingsFilledIcon,
                onChoose: () => {
                  setSettingsLibraryId(item.id);
                },
              },
            ],
          },
          {
            items: [
              {
                id: "delete",
                label: t("screens.adminArea.librariesPanel.deleteLibrary"),
                icon: BinFilledIcon,
                isDestructive: true,
                onChoose: () => {
                  setDeleting(item);
                },
              },
            ],
          },
        ],
      ),
    ],
    [],
  );
  const rowsOf = (list: Library[]): LibraryRow[] =>
    list.map((library) => ({
      ...library,
      reading: readingOf(progress, library.id),
      work: workOf(progress, library.id),
    }));
  const own = rowsOf(libraries.filter((library) => (library.linkedServerId ?? null) === null));
  const linked = rowsOf(libraries.filter((library) => (library.linkedServerId ?? null) !== null));
  const faceList = faces.data;
  const serverNameOf = useCallback(
    (library: Library) =>
      faceList?.find((server) => server.id === library.linkedServerId)?.name ?? "",
    [faceList],
  );
  const linkedColumns = useMemo<DataTableColumn<LibraryRow>[]>(
    () => [
      {
        id: "name",
        header: t("common.library"),
        accessorFn: (library) => library.name,
        cell: ({ row }) => (
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="flex items-center gap-2">
              <span className="truncate font-medium text-text">{row.original.name}</span>
              <Badge size="sm">
                {row.original.flavour ?? LIBRARY_KIND_NAMES[row.original.kind].label}
              </Badge>
            </span>

            <span className="truncate text-xs text-muted">
              {t("common.fromName", { name: serverNameOf(row.original) })}
            </span>
          </span>
        ),
      },
      ...columns.filter((column) => column.id === "items" || column.id === "scanned"),
      {
        id: "act",
        header: "",
        enableSorting: false,
        cell: ({ row }) => {
          const serverId = row.original.linkedServerId ?? "";

          return (
            <span className="flex justify-end">
              <GroupedMenu
                label={t("common.actionsForName", { name: row.original.name })}
                groups={[
                  {
                    items: [
                      {
                        id: "sync",
                        label: t("screens.adminArea.linkedServersPanel.readAgainNow"),
                        icon: RefreshCwFilledIcon,
                        isDisabled: syncing !== null,
                        onChoose: () => {
                          void latest.current.sync(serverId, serverNameOf(row.original));
                        },
                      },
                    ],
                  },
                ]}
              />
            </span>
          );
        },
      },
    ],
    [columns, serverNameOf, syncing],
  );

  return (
    <Card
      title={t("common.libraries")}
      padding="none"
      className="min-h-[calc(100dvh-5.5rem)] [&>.v-card-body]:flex [&>.v-card-body]:flex-col"
      actions={
        <>
          <PanelCardAction
            icon={PlusFilledIcon}
            onClick={() => {
              setIsAdding(true);
            }}
          >
            {t("common.addLibrary")}
          </PanelCardAction>
          <PanelCardMenu
            label={t("screens.adminArea.librariesPanel.libraryActions")}
            groups={[
              {
                items: [
                  {
                    id: "scanAll",
                    label: isScanningAll
                      ? t("screens.adminArea.librariesPanel.scanningAllLibraries")
                      : t("screens.adminArea.adminSetupGuide.scanAll"),
                    icon: RotateCwFilledIcon,
                    isDisabled: isBusy || isScanningAll,
                    onChoose: onScanAll,
                  },
                  {
                    id: "resetAll",
                    label: isResettingAll
                      ? t("screens.adminArea.librariesPanel.resettingAndRebuilding")
                      : t("common.resetAndRebuild"),
                    icon: BinFilledIcon,
                    isDestructive: true,
                    isDisabled: isBusy || isResettingAll,
                    onChoose: () => {
                      setIsConfirmingReset(true);
                    },
                  },
                ],
              },
            ]}
          />
        </>
      }
    >
      {isUnreachable ? (
        <p className="p-6 text-sm text-muted">
          {t("screens.adminArea.librariesPanel.theLibrariesCouldNotBeRead")}
        </p>
      ) : isReading ? (
        <Spinner center="area" size="sm" label={t("common.readingTheLibraries")} />
      ) : (
        <>
          {isSetupHidden || onOpenSettings === undefined || onHideSetup === undefined ? null : (
            <div className="p-3 empty:hidden">
              <AdminSetupGuide
                hasLibrary={libraries.length > 0}
                hasCatalogueKey={hasCatalogueKey}
                hasScanned={libraries.some((library) => library.lastScannedAt !== null)}
                isScanning={isScanningAll}
                onAddLibrary={() => {
                  setIsAdding(true);
                }}
                onOpenSettings={onOpenSettings}
                onScanAll={onScanAll}
                onHide={onHideSetup}
              />
            </div>
          )}

          {libraries.length === 0 ? (
            <p className="p-6 text-sm text-muted">
              {t("screens.adminArea.librariesPanel.noLibrariesYetAddOnePointing")}
            </p>
          ) : linked.length === 0 ? (
            <DataTable
              height="fill"
              className="flex-1"
              label={t("screens.adminArea.librariesPanel.libraryRoots")}
              columns={columns}
              rows={own}
            />
          ) : (
            <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto pb-2">
              {own.length === 0 ? null : (
                <TableSection title={t("common.thisServer")}>
                  <DataTable
                    height="compact"
                    label={t("common.thisServer")}
                    columns={columns}
                    rows={own}
                  />
                </TableSection>
              )}

              <TableSection title={t("common.linkedServers")}>
                <DataTable
                  height="compact"
                  label={t("common.linkedServers")}
                  columns={linkedColumns}
                  rows={linked}
                />
              </TableSection>
            </div>
          )}
        </>
      )}

      <RunningWorkDialog
        title={watching?.name ?? ""}
        isOpen={watching !== null && watchedWork.length > 0}
        progress={watchedWork.map((entry) => ({
          label: describeScanKind(entry.kind, watching?.name ?? ""),
          phase: entry.phase,
          processed: entry.processed,
          total: entry.total,
          item: entry.item,
          isStopping: entry.isStopping,
        }))}
        tasks={working.filter(
          (job) =>
            job.correlationId !== null &&
            watchedWork.some((entry) => entry.jobId === job.correlationId),
        )}
        onClose={() => {
          setWatching(null);
        }}
      />

      <AlertDialog
        title={
          deleting === null
            ? t("screens.adminArea.librariesPanel.deleteThisLibrary")
            : t("common.deleteName", { name: deleting.name })
        }
        detail={t("screens.adminArea.librariesPanel.valenceForgetsThisLibraryAndEverything")}
        confirmLabel={t("screens.adminArea.librariesPanel.deleteLibrary")}
        destructive
        busy={isDeleting}
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) {
            setDeleting(null);
          }
        }}
        onConfirm={() => {
          const doomed = deleting;

          if (doomed === null) {
            return;
          }

          setIsDeleting(true);

          void deleteLibrary(doomed.id)
            .then(() => {
              tellOutcome(t("common.deletedName", { name: doomed.name }), null);
              onLibraryDeleted(doomed.id);
            })
            .catch(() => {
              failed(t("common.nameCouldNotBeDeleted", { name: doomed.name }));
            })
            .finally(() => {
              setIsDeleting(false);
              setDeleting(null);
            });
        }}
      />

      <AlertDialog
        title={
          rereading === null
            ? t("screens.adminArea.librariesPanel.readEveryFileAgain2")
            : t("screens.adminArea.librariesPanel.readEveryFileInNameAgain", {
                name: rereading.name,
              })
        }
        detail={t("screens.adminArea.librariesPanel.everyFileIsProbedAgainRather")}
        confirmLabel={t("screens.adminArea.librariesPanel.readEveryFileAgain")}
        open={rereading !== null}
        onOpenChange={(open) => {
          if (!open) {
            setRereading(null);
          }
        }}
        onConfirm={() => {
          if (rereading === null) {
            return;
          }

          onScan(rereading.id, true);
          setRereading(null);
        }}
      />

      <AddLibraryDialog
        isOpen={isAdding}
        onClose={() => {
          setIsAdding(false);
        }}
        onCreated={(library) => {
          setIsAdding(false);
          onLibraryCreated(library);
        }}
      />

      <AlertDialog
        title={t("screens.adminArea.librariesPanel.resetAndRebuildEveryLibrary")}
        detail={t("screens.adminArea.librariesPanel.everyItemInEveryLibraryWill")}
        confirmLabel={t("common.resetAndRebuild")}
        destructive
        busy={isResettingAll}
        open={isConfirmingReset}
        onOpenChange={(open) => {
          if (!open) {
            setIsConfirmingReset(false);
          }
        }}
        onConfirm={() => {
          setIsConfirmingReset(false);
          onResetAll();
        }}
      />

      <UploadMediaDialog
        library={uploadingTo}
        onClose={() => {
          setUploadingTo(null);
        }}
        onUploaded={(uploaded) => {
          onScan(uploaded.id);
        }}
      />

      <LibrarySettingsDialog
        key={settingsLibraryId ?? "none"}
        profiles={profiles}
        arrApps={arrApps}
        library={libraries.find((entry) => entry.id === settingsLibraryId) ?? null}
        isOpen={settingsLibraryId !== null}
        onClose={() => {
          setSettingsLibraryId(null);
        }}
        onUpdated={onLibraryUpdated}
        onRegenerate={onRegeneratePreviews}
      />
    </Card>
  );
};

LibrariesPanel.displayName = "LibrariesPanel";

export { LibrariesPanel };
