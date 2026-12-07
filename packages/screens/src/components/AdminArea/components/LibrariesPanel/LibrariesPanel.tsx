import { Spinner } from '@ValenceUI/Spinner';
import { rowActionsColumn } from '@ValenceUI/DataTable/rowActionsColumn';
import { isVideoKind } from '@ValenceContracts/functions/isVideoKind';
import { tellOutcome } from '@ValenceScreens/admin/tellOutcome';
import { Icon } from '@ValenceUI/Icon';
import {
  Bin as BinFilledIcon,
  FileArrowUp as FileArrowUpFilledIcon,
  Images as ImagesFilledIcon,
  Info as InfoIcon,
  Plus as PlusFilledIcon,
  RefreshCw as RefreshCwFilledIcon,
  RotateCw as RotateCwFilledIcon,
  Settings as SettingsFilledIcon,
} from '@keyline-icons/react/fill';
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { linkingQueries } from '@ValenceClient/query/linkingQueries';
import { useSyncLinkedServer } from '@ValenceScreens/admin/useSyncLinkedServer';
import { TableSection } from '@ValenceScreens/components/AdminArea/components/TableSection/TableSection';
import { UploadMediaDialog } from '@ValenceScreens/components/AdminArea/components/UploadMediaDialog/UploadMediaDialog';
import { AdminSetupGuide } from '@ValenceScreens/components/AdminArea/components/AdminSetupGuide/AdminSetupGuide';
import { ActionMenu } from '@ValenceUI/ActionMenu';
import { ConfirmDialog } from '@ValenceUI/ConfirmDialog';
import { notify } from '@ValenceUI/notify';
import { deleteLibrary } from '@ValenceClient/library/fetchLibrary';
import { formatBytes } from '@ValenceCore/functions/formatBytes';
import { describeItemCount } from './describeItemCount';
import { IconTile } from '@ValenceScreens/components/IconTile/IconTile';
import { Badge } from '@ValenceUI/Badge';
import { DataTable } from '@ValenceUI/DataTable';
import { Button } from '@ValenceUI/Button';
import { cn } from '@ValenceUI/cn';
import { describeScanResult } from '@ValenceClient/admin/describeScanResult';
import { AddLibraryDialog } from '@ValenceScreens/components/AddLibraryDialog/AddLibraryDialog';
import { LibrarySettingsDialog } from '@ValenceScreens/components/AdminArea/components/LibrarySettingsDialog/LibrarySettingsDialog';
import { RunningWorkDialog } from '@ValenceScreens/components/AdminArea/components/RunningWorkDialog/RunningWorkDialog';
import { describeScanKind } from '@ValenceScreens/components/AdminArea/describeScanKind';
import { describeSince } from '@ValenceScreens/components/AdminArea/describeSince';
import { libraryLookOf } from '@ValenceScreens/components/AdminArea/libraryLookOf';
import type { DataTableColumn } from '@ValenceUI/DataTable.types';
import type { Library } from '@ValenceContracts/schemas/Library';
import type { LibrariesPanelProps } from './LibrariesPanel.types';
import { PanelCardMenu } from '@ValenceScreens/components/PanelCardMenu/PanelCardMenu';
import { PanelCardAction } from '@ValenceScreens/components/PanelCardAction/PanelCardAction';
import { PanelCard } from '@ValenceUI/PanelCard';
import { FolderLink } from '@ValenceScreens/components/FolderLink/FolderLink';
import { readingOf } from '@ValenceScreens/components/AdminArea/readingOf';
import { workOf } from '@ValenceScreens/components/AdminArea/workOf';
import { STATUS_LOOK } from '@ValenceClient/status/STATUS_LOOK';
import { LIBRARY_KIND_NAMES } from '@ValenceScreens/components/AdminArea/LIBRARY_KIND_NAMES';
import { say } from '@ValenceI18n/say';
import { useAdminCommand } from '@ValenceScreens/admin/useAdminCommand';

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

  useAdminCommand('addLibrary', () => {
    setIsAdding(true);
  });
  const [isConfirmingReset, setIsConfirmingReset] = useState(false);
  const [settingsLibraryId, setSettingsLibraryId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Library | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [rereading, setRereading] = useState<Library | null>(null);
  const [watching, setWatching] = useState<Library | null>(null);
  const [uploadingTo, setUploadingTo] = useState<Library | null>(null);

  const watchedWork = watching === null ? [] : workOf(progress, watching.id);

  const isBusy =
    libraries.length === 0 ||
    libraries.some((entry) => readingOf(progress, entry.id) !== undefined);

  const columns = useMemo<DataTableColumn<Library>[]>(
    () => [
      {
        id: 'name',
        header: say('common.library'),
        accessorFn: (library) => library.name,
        cell: ({ row }) => {
          const look = libraryLookOf(row.original.kind, row.original.flavour);

          return (
            <span className="flex min-w-0 items-center gap-3">
              <IconTile of={look.icon} colour={look.colour} />
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="truncate font-medium text-text">
                  {row.original.name}
                  <span className="sr-only"> {row.original.flavour ?? look.label}</span>
                </span>
                <span className="flex min-w-0 items-center text-xs text-text-muted">
                  <FolderLink
                    shown={row.original.path}
                    folder={row.original.path}
                    onOpen={onOpenFolder}
                  />
                </span>
              </span>
            </span>
          );
        },
      },
      {
        id: 'items',
        header: say('common.items'),
        accessorFn: (library) => library.itemCount,
        cell: ({ row }) => (
          <span className="whitespace-nowrap tabular-nums text-text-muted">
            {describeItemCount(row.original.kind, row.original.itemCount)}
          </span>
        ),
      },
      {
        id: 'size',
        header: say('common.size'),
        meta: { hidesOnPhones: true },
        accessorFn: (library) => library.sizeBytes ?? -1,
        cell: ({ row }) => (
          <span className="whitespace-nowrap tabular-nums text-text-muted">
            {row.original.sizeBytes === undefined ? '—' : formatBytes(row.original.sizeBytes)}
          </span>
        ),
      },
      {
        id: 'scanned',
        header: say('screens.adminArea.librariesPanel.lastRead'),
        accessorFn: (library) => library.lastScannedAt ?? '',
        cell: ({ row }) => (
          <div className="flex flex-col gap-0.5">
            <span className="whitespace-nowrap text-xs text-text-muted">
              {describeSince(row.original.lastScannedAt, Date.now())}
            </span>

            {row.original.lastScan === undefined ? null : (
              <span
                className={cn(
                  'whitespace-nowrap text-xs',
                  row.original.lastScan.failed === 0 ? 'text-text-muted' : 'text-danger',
                )}
              >
                {describeScanResult(row.original.lastScan)}
              </span>
            )}
          </div>
        ),
      },
      {
        id: 'state',
        header: say('common.status'),
        enableSorting: false,
        cell: ({ row }) => {
          const busy = workOf(progress, row.original.id);

          if (busy.length === 0) {
            return (
              <Badge size="sm" tone="success">
                {say('common.upToDate')}
              </Badge>
            );
          }

          return (
            <span className="flex items-center gap-1.5">
              <Badge size="sm" tone={STATUS_LOOK.working.tone}>
                {readingOf(progress, row.original.id) === undefined
                  ? STATUS_LOOK.working.label
                  : say('common.reading')}
              </Badge>

              <Button
                variant="subtle"
                size="none"
                isIconOnly
                label={say('screens.adminArea.librariesPanel.whatNameIsDoing', {
                  name: row.original.name,
                })}
                onClick={() => {
                  setWatching(row.original);
                }}
              >
                <Icon of={InfoIcon} size={15} className="opacity-80" />
              </Button>
            </span>
          );
        },
      },
      {
        id: 'scan',
        header: '',
        enableSorting: false,
        meta: { shrinks: true, hidesOnPhones: true },
        cell: ({ row }) => (
          <Button
            variant="ghost"
            size="sm"
            label={say('common.scanForChanges')}
            disabled={readingOf(progress, row.original.id) !== undefined}
            onClick={() => {
              onScan(row.original.id);
            }}
          >
            {say('screens.adminArea.liveTvPanel.scanNow')}
            <Icon of={RefreshCwFilledIcon} size={14} />
          </Button>
        ),
      },
      rowActionsColumn(
        (item) => item.name,
        (item) => [
          {
            items: [
              {
                id: 'scan',
                label: say('common.scanForChanges'),
                icon: <Icon of={RefreshCwFilledIcon} size={15} />,
                isDisabled: readingOf(progress, item.id) !== undefined,
                onChoose: () => {
                  onScan(item.id);
                },
              },
              {
                id: 'upload',
                label: say('common.uploadMedia'),
                icon: <Icon of={FileArrowUpFilledIcon} size={15} />,
                onChoose: () => {
                  setUploadingTo(item);
                },
              },
              {
                id: 'reread',
                label: say('screens.adminArea.librariesPanel.readEveryFileAgain'),
                icon: <Icon of={RotateCwFilledIcon} size={15} />,
                isDisabled: readingOf(progress, item.id) !== undefined,
                onChoose: () => {
                  setRereading(item);
                },
              },
              ...(isVideoKind(item.kind)
                ? [
                    {
                      id: 'previews',
                      label: say('common.generateMissingPreviews'),
                      icon: <Icon of={ImagesFilledIcon} size={15} />,
                      isDisabled: readingOf(progress, item.id) !== undefined,
                      onChoose: () => {
                        onRegeneratePreviews(item.id);
                      },
                    },
                  ]
                : []),
            ],
          },
          {
            items: [
              {
                id: 'settings',
                label: say('screens.adminArea.librariesPanel.librarySettings'),
                icon: <Icon of={SettingsFilledIcon} size={15} />,
                onChoose: () => {
                  setSettingsLibraryId(item.id);
                },
              },
            ],
          },
          {
            items: [
              {
                id: 'delete',
                label: say('screens.adminArea.librariesPanel.deleteLibrary'),
                icon: <Icon of={BinFilledIcon} size={15} />,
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
    [onScan, onRegeneratePreviews, onOpenFolder, progress],
  );
  const own = libraries.filter((library) => (library.linkedServerId ?? null) === null);
  const linked = libraries.filter((library) => (library.linkedServerId ?? null) !== null);
  const serverNameOf = (library: Library) =>
    faces.data?.find((server) => server.id === library.linkedServerId)?.name ?? '';
  const linkedColumns: DataTableColumn<Library>[] = [
    {
      id: 'name',
      header: say('common.library'),
      accessorFn: (library) => library.name,
      cell: ({ row }) => (
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="flex items-center gap-2">
            <span className="truncate font-medium text-text">{row.original.name}</span>
            <Badge size="sm">
              {row.original.flavour ?? LIBRARY_KIND_NAMES[row.original.kind].label}
            </Badge>
          </span>

          <span className="truncate text-xs text-text-muted">
            {say('common.fromName', { name: serverNameOf(row.original) })}
          </span>
        </span>
      ),
    },
    ...columns.filter((column) => column.id === 'items' || column.id === 'scanned'),
    {
      id: 'act',
      header: '',
      enableSorting: false,
      cell: ({ row }) => {
        const serverId = row.original.linkedServerId ?? '';

        return (
          <span className="flex justify-end">
            <ActionMenu
              label={say('common.actionsForName', { name: row.original.name })}
              groups={[
                {
                  items: [
                    {
                      id: 'sync',
                      label: say('screens.adminArea.linkedServersPanel.readAgainNow'),
                      icon: <Icon of={RefreshCwFilledIcon} size={15} />,
                      isDisabled: syncing !== null,
                      onChoose: () => {
                        void sync(serverId, serverNameOf(row.original));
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
  ];

  return (
    <PanelCard
      title={say('common.libraries')}
      isFlush
      actions={
        <>
          <PanelCardAction
            icon={PlusFilledIcon}
            onClick={() => {
              setIsAdding(true);
            }}
          >
            {say('common.addLibrary')}
          </PanelCardAction>
          <PanelCardMenu
            label={say('screens.adminArea.librariesPanel.libraryActions')}
            groups={[
              {
                items: [
                  {
                    id: 'scanAll',
                    label: isScanningAll
                      ? say('screens.adminArea.librariesPanel.scanningAllLibraries')
                      : say('screens.adminArea.adminSetupGuide.scanAll'),
                    icon: <Icon of={RotateCwFilledIcon} size={15} />,
                    isDisabled: isBusy || isScanningAll,
                    onChoose: onScanAll,
                  },
                  {
                    id: 'resetAll',
                    label: isResettingAll
                      ? say('screens.adminArea.librariesPanel.resettingAndRebuilding')
                      : say('common.resetAndRebuild'),
                    icon: <Icon of={BinFilledIcon} size={15} />,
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
        <p className="p-6 text-sm text-text-muted">
          {say('screens.adminArea.librariesPanel.theLibrariesCouldNotBeRead')}
        </p>
      ) : isReading ? (
        <Spinner isCentered size="sm" label={say('common.readingTheLibraries')} />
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
            <p className="p-6 text-sm text-text-muted">
              {say('screens.adminArea.librariesPanel.noLibrariesYetAddOnePointing')}
            </p>
          ) : linked.length === 0 ? (
            <DataTable
              height="fills"
              label={say('screens.adminArea.librariesPanel.libraryRoots')}
              columns={columns}
              rows={own}
            />
          ) : (
            <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto pb-2">
              {own.length === 0 ? null : (
                <TableSection title={say('common.thisServer')}>
                  <DataTable
                    height="compact"
                    label={say('common.thisServer')}
                    columns={columns}
                    rows={own}
                  />
                </TableSection>
              )}

              <TableSection title={say('common.linkedServers')}>
                <DataTable
                  height="compact"
                  label={say('common.linkedServers')}
                  columns={linkedColumns}
                  rows={linked}
                />
              </TableSection>
            </div>
          )}
        </>
      )}

      <RunningWorkDialog
        title={watching?.name ?? ''}
        isOpen={watching !== null && watchedWork.length > 0}
        progress={watchedWork.map((entry) => ({
          label: describeScanKind(entry.kind, watching?.name ?? ''),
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

      <ConfirmDialog
        title={
          deleting === null
            ? say('screens.adminArea.librariesPanel.deleteThisLibrary')
            : say('common.deleteName', { name: deleting.name })
        }
        detail={say('screens.adminArea.librariesPanel.valenceForgetsThisLibraryAndEverything')}
        confirmLabel={say('screens.adminArea.librariesPanel.deleteLibrary')}
        isDestructive
        isBusy={isDeleting}
        isOpen={deleting !== null}
        onClose={() => {
          setDeleting(null);
        }}
        onConfirm={() => {
          const doomed = deleting;

          if (doomed === null) {
            return;
          }

          setIsDeleting(true);

          void deleteLibrary(doomed.id)
            .then(() => {
              tellOutcome(say('common.deletedName', { name: doomed.name }), null);
              onLibraryDeleted(doomed.id);
            })
            .catch(() => {
              notify.failed(say('common.nameCouldNotBeDeleted', { name: doomed.name }));
            })
            .finally(() => {
              setIsDeleting(false);
              setDeleting(null);
            });
        }}
      />

      <ConfirmDialog
        title={
          rereading === null
            ? say('screens.adminArea.librariesPanel.readEveryFileAgain2')
            : say('screens.adminArea.librariesPanel.readEveryFileInNameAgain', {
                name: rereading.name,
              })
        }
        detail={say('screens.adminArea.librariesPanel.everyFileIsProbedAgainRather')}
        confirmLabel={say('screens.adminArea.librariesPanel.readEveryFileAgain')}
        isOpen={rereading !== null}
        onClose={() => {
          setRereading(null);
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

      <ConfirmDialog
        title={say('screens.adminArea.librariesPanel.resetAndRebuildEveryLibrary')}
        detail={say('screens.adminArea.librariesPanel.everyItemInEveryLibraryWill')}
        confirmLabel={say('common.resetAndRebuild')}
        isDestructive
        isBusy={isResettingAll}
        isOpen={isConfirmingReset}
        onClose={() => {
          setIsConfirmingReset(false);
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
        key={settingsLibraryId ?? 'none'}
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
    </PanelCard>
  );
};

LibrariesPanel.displayName = 'LibrariesPanel';

export { LibrariesPanel };
