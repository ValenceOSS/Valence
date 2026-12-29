import { StateWithReason } from '@ValenceScreens/components/AdminArea/components/StateWithReason/StateWithReason';
import { rowActionsColumn } from '@ValenceUI/DataTable/rowActionsColumn';
import { failureOfRefusal } from '@ValenceScreens/admin/failureOf';
import { tellOutcome } from '@ValenceScreens/admin/tellOutcome';
import { PanelCardInfo } from '@ValenceScreens/components/PanelCardInfo/PanelCardInfo';
import { PanelCardAction } from '@ValenceScreens/components/PanelCardAction/PanelCardAction';
import { translateMessageIfAny } from '@ValenceI18n/translateMessageIfAny';
import { t } from '@ValenceI18n/t';
import { useCallback, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bin as BinFilledIcon,
  Download as DownloadFilledIcon,
  Pen as PenFilledIcon,
  Plug as PlugFilledIcon,
  Plus as PlusFilledIcon,
  ToggleOff as ToggleOffIcon,
  ToggleOn as ToggleOnIcon,
} from '@keyline-icons/react/fill';
import { Badge } from '@ValenceUI/Badge';
import { ConfirmDialog } from '@ValenceUI/ConfirmDialog';
import { CouldNotRead } from '@ValenceUI/CouldNotRead';
import { DataTable } from '@ValenceUI/DataTable';
import { Icon } from '@ValenceUI/Icon';
import { Spinner } from '@ValenceUI/Spinner';
import { requestsQueries } from '@ValenceClient/query/requestsQueries';
import {
  changeArrApp,
  importArrIndexers,
  removeArrApp,
  testArrApp,
} from '@ValenceClient/requests/fetchArrApps';
import { PanelCard } from '@ValenceUI/PanelCard';
import { ARR_APP_NAMES } from '@ValenceScreens/components/AdminArea/ARR_APP_NAMES';
import { ArrAppDialog } from '@ValenceScreens/components/AdminArea/components/ArrAppDialog/ArrAppDialog';
import { describeArrAppState } from './describeArrAppState';
import { ArrImportDialog } from './components/ArrImportDialog/ArrImportDialog';
import { ConnectedAppsControl } from './components/ConnectedAppsControl/ConnectedAppsControl';
import type { DataTableColumn } from '@ValenceUI/DataTable.types';
import type { ArrApp } from '@ValenceContracts/schemas/ArrApp';
import { useAdminCommand } from '@ValenceScreens/admin/useAdminCommand';

/**
 * The Radarr, Sonarr, Lidarr and Prowlarr apps Valence is connected to: how each is, and the things
 * that can be done to one — changing it, testing it, bringing in a Prowlarr's indexers, switching it
 * on or off, and disconnecting it — with whatever went wrong shown above the table, and whether
 * Valence works the apps from a title's page.
 */
const ArrAppsPanel = () => {
  const cache = useQueryClient();
  const asked = useQuery(requestsQueries.arrApps());
  const [editing, setEditing] = useState<ArrApp | null>(null);
  const [isAdding, setIsAdding] = useState(false);

  useAdminCommand('connectApp', () => {
    setIsAdding(true);
  });
  const [isImporting, setIsImporting] = useState(false);

  useAdminCommand('bringInASetup', () => {
    setIsImporting(true);
  });
  const [removing, setRemoving] = useState<ArrApp | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const reread = useCallback(
    () =>
      Promise.all([
        cache.invalidateQueries({ queryKey: requestsQueries.arrApps().queryKey }),
        cache.invalidateQueries({ queryKey: requestsQueries.indexers().queryKey }),
      ]),
    [cache],
  );

  const columns = useMemo<DataTableColumn<ArrApp>[]>(() => {
    const test = (app: ArrApp) => {
      setBusyId(app.id);
      setProblem(null);

      void testArrApp(app.id)
        .then(({ value, refusal }) => {
          const failure =
            refusal?.message ??
            (value?.isWorking === false
              ? t('screens.adminArea.downloadsPanel.nameProblem', {
                  name: app.name,
                  problem: translateMessageIfAny(value.problem) ?? t('common.itDidNotAnswer'),
                })
              : null);

          tellOutcome(t('common.nameAnswered', { name: app.name }), failure);
          setProblem(failure);
        })
        .then(reread)
        .finally(() => {
          setBusyId(null);
        });
    };

    const importIndexers = (app: ArrApp) => {
      setBusyId(app.id);
      setProblem(null);

      void importArrIndexers(app.id)
        .then(({ value, refusal }) => {
          tellOutcome(
            value === null
              ? ''
              : t('screens.adminArea.indexersPanel.fromNameAddedUpdatedRemoved', {
                  name: app.name,
                  added: value.added.toString(),
                  updated: value.updated.toString(),
                  removed: value.removed.toString(),
                }),
            failureOfRefusal(refusal),
          );
          setProblem(refusal?.message ?? null);
        })
        .then(reread)
        .finally(() => {
          setBusyId(null);
        });
    };

    const switchOnOrOff = (app: ArrApp) => {
      setProblem(null);

      void changeArrApp(app.id, { isEnabled: !app.isEnabled })
        .then(({ refusal }) => {
          tellOutcome(
            app.isEnabled
              ? t('common.turnedOffName', { name: app.name })
              : t('common.turnedOnName', { name: app.name }),
            failureOfRefusal(refusal),
          );
          setProblem(refusal?.message ?? null);
        })
        .then(reread);
    };

    return [
      {
        id: 'name',
        header: t('screens.adminArea.arrAppDialog.app'),
        accessorFn: (app) => app.name,
        cell: ({ row }) => (
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="flex flex-wrap items-center gap-2">
              <span className="truncate font-medium text-text">{row.original.name}</span>
              <Badge size="sm">{ARR_APP_NAMES[row.original.kind]}</Badge>
            </span>

            <span className="truncate text-xs text-text-muted">{row.original.url}</span>
          </span>
        ),
      },
      {
        id: 'state',
        header: t('common.status'),
        accessorFn: (app) => describeArrAppState(app).label,
        cell: ({ row }) => {
          const state = describeArrAppState(row.original);

          return busyId === row.original.id ? (
            <Spinner size="sm" label={t('common.testingName', { name: row.original.name })} />
          ) : (
            <StateWithReason state={state} />
          );
        },
      },
      rowActionsColumn(
        (item) => item.name,
        (item) => [
          {
            items: [
              {
                id: 'change',
                label: t('common.change'),
                icon: <Icon of={PenFilledIcon} size={15} />,
                onChoose: () => {
                  setEditing(item);
                },
              },
              {
                id: 'test',
                label: t('common.test'),
                icon: <Icon of={PlugFilledIcon} size={15} />,
                isDisabled: busyId !== null,
                onChoose: () => {
                  test(item);
                },
              },
              ...(item.kind === 'prowlarr'
                ? [
                    {
                      id: 'import',
                      label: t('screens.adminArea.indexersPanel.importFromProwlarr'),
                      icon: <Icon of={DownloadFilledIcon} size={15} />,
                      isDisabled: busyId !== null,
                      onChoose: () => {
                        importIndexers(item);
                      },
                    },
                  ]
                : []),
              {
                id: 'switch',
                label: item.isEnabled ? t('common.switchOff') : t('common.switchOn'),
                icon: <Icon of={item.isEnabled ? ToggleOffIcon : ToggleOnIcon} size={15} />,
                onChoose: () => {
                  switchOnOrOff(item);
                },
              },
            ],
          },
          {
            items: [
              {
                id: 'remove',
                label: t('screens.adminArea.arrAppsPanel.disconnect'),
                icon: <Icon of={BinFilledIcon} size={15} />,
                isDestructive: true,
                onChoose: () => {
                  setRemoving(item);
                },
              },
            ],
          },
        ],
      ),
    ];
  }, [busyId, reread]);

  return (
    <PanelCard
      title={t('screens.adminArea.arrAppsPanel.connectedApps')}
      isFlush
      actions={
        <>
          <PanelCardAction
            icon={DownloadFilledIcon}
            onClick={() => {
              setIsImporting(true);
            }}
          >
            {t('screens.adminArea.arrAppsPanel.bringInASetup')}
          </PanelCardAction>
          <PanelCardAction
            icon={PlusFilledIcon}
            onClick={() => {
              setIsAdding(true);
            }}
          >
            {t('screens.adminArea.arrAppDialog.connectAnApp')}
          </PanelCardAction>
          <PanelCardInfo
            label={t('screens.adminArea.statStrip.aboutLabel', {
              label: t('screens.adminArea.arrAppsPanel.connectedApps'),
            })}
            detail={t('screens.adminArea.arrAppsPanel.radarrSonarrLidarrAndProwlarrYou')}
          />
        </>
      }
    >
      <ArrImportDialog
        isOpen={isImporting}
        onClose={() => {
          setIsImporting(false);
          void reread();
        }}
      />

      <ArrAppDialog
        isOpen={isAdding || editing !== null}
        app={editing}
        onClose={() => {
          setIsAdding(false);
          setEditing(null);
        }}
        onSaved={() => {
          void reread();
        }}
      />

      <ConfirmDialog
        title={
          removing === null
            ? t('screens.adminArea.arrAppsPanel.disconnect')
            : t('screens.adminArea.arrAppsPanel.disconnectName', { name: removing.name })
        }
        detail={
          removing?.kind === 'prowlarr'
            ? t('screens.adminArea.arrAppsPanel.theIndexersItBroughtInAre')
            : t('screens.adminArea.arrAppsPanel.nothingIsRemovedFromTheApp')
        }
        confirmLabel={t('screens.adminArea.arrAppsPanel.disconnect')}
        isDestructive
        isOpen={removing !== null}
        onClose={() => {
          setRemoving(null);
        }}
        onConfirm={() => {
          const gone = removing;

          setRemoving(null);

          if (gone !== null) {
            void removeArrApp(gone.id)
              .then((refusal) => {
                tellOutcome(
                  t('screens.adminArea.arrAppsPanel.disconnectedName', { name: gone.name }),
                  failureOfRefusal(refusal),
                );
                setProblem(refusal?.message ?? null);
              })
              .then(reread);
          }
        }}
      />

      {problem === null ? null : (
        <p role="alert" className="px-4 pt-3 text-sm text-danger">
          {problem}
        </p>
      )}

      {asked.isError ? (
        <CouldNotRead
          said={t('screens.adminArea.arrAppsPanel.theConnectedAppsCouldNotBe')}
          isTryingAgain={asked.isFetching}
          onTryAgain={() => {
            void asked.refetch();
          }}
        />
      ) : asked.isPending ? (
        <Spinner
          isCentered
          label={t('screens.adminArea.arrAppsPanel.readingTheConnectedApps')}
          size="sm"
        />
      ) : (
        <DataTable
          label={t('screens.adminArea.arrAppsPanel.connectedApps')}
          columns={columns}
          rows={asked.data}
          getRowId={(app) => app.id}
          emptyMessage={t('screens.adminArea.arrAppsPanel.noneYetConnectARadarrSonarr')}
        />
      )}

      {(asked.data?.length ?? 0) === 0 ? null : <ConnectedAppsControl />}
    </PanelCard>
  );
};

ArrAppsPanel.displayName = 'ArrAppsPanel';

export { ArrAppsPanel };
