import { StateWithReason } from "@ValenceScreens/components/AdminArea/components/StateWithReason/StateWithReason";
import { groupedMenuColumn } from "@ValenceScreens/components/GroupedMenu/groupedMenuColumn";
import { failureOfRefusal } from "@ValenceScreens/admin/failureOf";
import { tellOutcome } from "@ValenceScreens/admin/tellOutcome";
import { PanelCardInfo } from "@ValenceScreens/components/PanelCardInfo/PanelCardInfo";
import { PanelCardAction } from "@ValenceScreens/components/PanelCardAction/PanelCardAction";
import { translateMessageIfAny } from "@ValenceI18n/translateMessageIfAny";
import { t } from "@ValenceI18n/t";
import { useCallback, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bin as BinFilledIcon,
  Download as DownloadFilledIcon,
  Pen as PenFilledIcon,
  Plug as PlugFilledIcon,
  Plus as PlusFilledIcon,
  ToggleOff as ToggleOffIcon,
  ToggleOn as ToggleOnIcon,
} from "@keyline-icons/react/fill";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { AlertDialog } from "@ValenceLabs/core/components/AlertDialog/AlertDialog";
import { ErrorState } from "@ValenceLabs/core/components/ErrorState/ErrorState";
import { DataTable } from "@ValenceLabs/core/components/DataTable/DataTable";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { requestsQueries } from "@ValenceClient/query/requestsQueries";
import {
  changeArrApp,
  importArrIndexers,
  removeArrApp,
  testArrApp,
} from "@ValenceClient/requests/fetchArrApps";
import { Card } from "@ValenceLabs/core/components/Card/Card";
import { ARR_APP_NAMES } from "@ValenceScreens/components/AdminArea/ARR_APP_NAMES";
import { ArrAppDialog } from "@ValenceScreens/components/AdminArea/components/ArrAppDialog/ArrAppDialog";
import { describeArrAppState } from "@ValenceScreens/components/AdminArea/components/ArrAppsPanel/describeArrAppState";
import { ArrImportDialog } from "@ValenceScreens/components/AdminArea/components/ArrAppsPanel/components/ArrImportDialog/ArrImportDialog";
import { ConnectedAppsControl } from "@ValenceScreens/components/AdminArea/components/ArrAppsPanel/components/ConnectedAppsControl/ConnectedAppsControl";
import type { DataTableColumn } from "@ValenceLabs/core/components/DataTable/DataTable.types";
import type { ArrApp } from "@ValenceContracts/schemas/ArrApp";
import { useAdminCommand } from "@ValenceScreens/admin/useAdminCommand";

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

  useAdminCommand("connectApp", () => {
    setIsAdding(true);
  });
  const [isImporting, setIsImporting] = useState(false);

  useAdminCommand("bringInASetup", () => {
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
              ? t("screens.adminArea.downloadsPanel.nameProblem", {
                  name: app.name,
                  problem: translateMessageIfAny(value.problem) ?? t("common.itDidNotAnswer"),
                })
              : null);

          tellOutcome(t("common.nameAnswered", { name: app.name }), failure);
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
              ? ""
              : t("screens.adminArea.indexersPanel.fromNameAddedUpdatedRemoved", {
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
              ? t("common.turnedOffName", { name: app.name })
              : t("common.turnedOnName", { name: app.name }),
            failureOfRefusal(refusal),
          );
          setProblem(refusal?.message ?? null);
        })
        .then(reread);
    };

    return [
      {
        id: "name",
        header: t("screens.adminArea.arrAppDialog.app"),
        accessorFn: (app) => app.name,
        cell: ({ row }) => (
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="flex flex-wrap items-center gap-2">
              <span className="truncate font-medium text-text">{row.original.name}</span>
              <Badge size="sm">{ARR_APP_NAMES[row.original.kind]}</Badge>
            </span>

            <span className="truncate text-xs text-muted">{row.original.url}</span>
          </span>
        ),
      },
      {
        id: "state",
        header: t("common.status"),
        accessorFn: (app) => describeArrAppState(app).label,
        cell: ({ row }) => {
          const state = describeArrAppState(row.original);

          return busyId === row.original.id ? (
            <Spinner size="sm" label={t("common.testingName", { name: row.original.name })} />
          ) : (
            <StateWithReason state={state} />
          );
        },
      },
      groupedMenuColumn(
        (item) => item.name,
        (item) => [
          {
            items: [
              {
                id: "change",
                label: t("common.change"),
                icon: PenFilledIcon,
                onChoose: () => {
                  setEditing(item);
                },
              },
              {
                id: "test",
                label: t("common.test"),
                icon: PlugFilledIcon,
                isDisabled: busyId !== null,
                onChoose: () => {
                  test(item);
                },
              },
              ...(item.kind === "prowlarr"
                ? [
                    {
                      id: "import",
                      label: t("screens.adminArea.indexersPanel.importFromProwlarr"),
                      icon: DownloadFilledIcon,
                      isDisabled: busyId !== null,
                      onChoose: () => {
                        importIndexers(item);
                      },
                    },
                  ]
                : []),
              {
                id: "switch",
                label: item.isEnabled ? t("common.switchOff") : t("common.switchOn"),
                icon: item.isEnabled ? ToggleOffIcon : ToggleOnIcon,
                onChoose: () => {
                  switchOnOrOff(item);
                },
              },
            ],
          },
          {
            items: [
              {
                id: "remove",
                label: t("screens.adminArea.arrAppsPanel.disconnect"),
                icon: BinFilledIcon,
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
    <Card
      title={t("screens.adminArea.arrAppsPanel.connectedApps")}
      padding="none"
      actions={
        <>
          <PanelCardAction
            icon={DownloadFilledIcon}
            onClick={() => {
              setIsImporting(true);
            }}
          >
            {t("screens.adminArea.arrAppsPanel.bringInASetup")}
          </PanelCardAction>
          <PanelCardAction
            icon={PlusFilledIcon}
            onClick={() => {
              setIsAdding(true);
            }}
          >
            {t("screens.adminArea.arrAppDialog.connectAnApp")}
          </PanelCardAction>
          <PanelCardInfo
            label={t("screens.adminArea.statStrip.aboutLabel", {
              label: t("screens.adminArea.arrAppsPanel.connectedApps"),
            })}
            detail={t("screens.adminArea.arrAppsPanel.radarrSonarrLidarrAndProwlarrYou")}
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

      <AlertDialog
        title={
          removing === null
            ? t("screens.adminArea.arrAppsPanel.disconnect")
            : t("screens.adminArea.arrAppsPanel.disconnectName", { name: removing.name })
        }
        detail={
          removing?.kind === "prowlarr"
            ? t("screens.adminArea.arrAppsPanel.theIndexersItBroughtInAre")
            : t("screens.adminArea.arrAppsPanel.nothingIsRemovedFromTheApp")
        }
        confirmLabel={t("screens.adminArea.arrAppsPanel.disconnect")}
        destructive
        open={removing !== null}
        onOpenChange={(open) => {
          if (!open) {
            setRemoving(null);
          }
        }}
        onConfirm={() => {
          const gone = removing;

          setRemoving(null);

          if (gone !== null) {
            void removeArrApp(gone.id)
              .then((refusal) => {
                tellOutcome(
                  t("screens.adminArea.arrAppsPanel.disconnectedName", { name: gone.name }),
                  failureOfRefusal(refusal),
                );
                setProblem(refusal?.message ?? null);
              })
              .then(reread);
          }
        }}
      />

      {problem === null ? null : (
        <p role="alert" className="px-4 pt-3 text-sm text-error">
          {problem}
        </p>
      )}

      {asked.isError ? (
        <ErrorState
          tryAgainLabel={t("common.tryAgain")}
          size="compact"
          title={t("screens.adminArea.arrAppsPanel.theConnectedAppsCouldNotBe")}
          tryingAgain={asked.isFetching}
          onTryAgain={() => {
            void asked.refetch();
          }}
        />
      ) : asked.isPending ? (
        <Spinner
          center="area"
          label={t("screens.adminArea.arrAppsPanel.readingTheConnectedApps")}
          size="sm"
        />
      ) : (
        <DataTable
          label={t("screens.adminArea.arrAppsPanel.connectedApps")}
          columns={columns}
          rows={asked.data}
          getRowId={(app) => app.id}
          empty={t("screens.adminArea.arrAppsPanel.noneYetConnectARadarrSonarr")}
        />
      )}

      {(asked.data?.length ?? 0) === 0 ? null : <ConnectedAppsControl />}
    </Card>
  );
};

ArrAppsPanel.displayName = "ArrAppsPanel";

export { ArrAppsPanel };
