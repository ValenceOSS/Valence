import { translateMessageIfAny } from "@ValenceI18n/translateMessageIfAny";
import { t } from "@ValenceI18n/t";
import { failureOfRefusal } from "@ValenceScreens/admin/failureOf";
import { tellOutcome } from "@ValenceScreens/admin/tellOutcome";
import { PanelCardAction } from "@ValenceScreens/components/PanelCardAction/PanelCardAction";
import { Plus as PlusFilledIcon } from "@keyline-icons/react/fill";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertDialog } from "@ValenceLabs/core/components/AlertDialog/AlertDialog";
import { ErrorState } from "@ValenceLabs/core/components/ErrorState/ErrorState";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { TabPanel } from "@ValenceLabs/core/components/TabPanel/TabPanel";
import { Tab } from "@ValenceLabs/core/components/Tab/Tab";
import { TabList } from "@ValenceLabs/core/components/TabList/TabList";
import { Tabs } from "@ValenceLabs/core/components/Tabs/Tabs";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { requestsQueries } from "@ValenceClient/query/requestsQueries";
import {
  changeDownloadClient,
  removeDownloadClient,
  testDownloadClient,
} from "@ValenceClient/requests/fetchDownloadClients";
import {
  fileQueuedDownload,
  pauseQueuedDownload,
  removeQueuedDownload,
  resumeQueuedDownload,
  watchDownloadQueue,
} from "@ValenceClient/requests/fetchDownloadQueue";
import { Card } from "@ValenceLabs/core/components/Card/Card";
import { DownloadClientDialog } from "@ValenceScreens/components/AdminArea/components/DownloadClientDialog/DownloadClientDialog";
import { RemoveDownloadDialog } from "@ValenceScreens/components/AdminArea/components/RemoveDownloadDialog/RemoveDownloadDialog";
import { DownloadClientsTable } from "@ValenceScreens/components/AdminArea/components/DownloadsPanel/components/DownloadClientsTable/DownloadClientsTable";
import { DownloadQueueTable } from "@ValenceScreens/components/AdminArea/components/DownloadsPanel/components/DownloadQueueTable/DownloadQueueTable";
import { ChosenDownloadsBar } from "@ValenceScreens/components/AdminArea/components/DownloadsPanel/components/ChosenDownloadsBar/ChosenDownloadsBar";
import { PAUSABLE_STATES } from "@ValenceScreens/components/AdminArea/components/DownloadsPanel/PAUSABLE_STATES";
import { ArrQueueTable } from "@ValenceScreens/components/AdminArea/components/DownloadsPanel/components/ArrQueueTable/ArrQueueTable";
import { GiveUpRulesList } from "@ValenceScreens/components/AdminArea/components/DownloadsPanel/components/GiveUpRulesList/GiveUpRulesList";
import { MusicSourcesList } from "@ValenceScreens/components/AdminArea/components/DownloadsPanel/components/MusicSourcesList/MusicSourcesList";
import { describeSpeeds } from "@ValenceScreens/components/AdminArea/components/DownloadsPanel/describeSpeeds";
import type { DownloadClient } from "@ValenceContracts/schemas/DownloadClient";
import type { Library } from "@ValenceContracts/schemas/Library";
import type { QueuedDownload } from "@ValenceContracts/schemas/DownloadQueue";
import { useAdminCommand } from "@ValenceScreens/admin/useAdminCommand";
import { usePageIsShown } from "@ValenceScreens/visibility/usePageIsShown";

const DOWNLOADS_TABS = ["queue", "apps", "clients", "rules"] as const;

const NO_LIBRARIES: readonly Library[] = [];

const NO_DOWNLOADS: readonly QueuedDownload[] = [];

type DownloadsTab = (typeof DOWNLOADS_TABS)[number];

/**
 * Whether a string the tab row handed back names one of this page's tabs.
 *
 * @param value - What was chosen.
 * @returns Whether it names a tab.
 */
const isDownloadsTab = (value: string): value is DownloadsTab =>
  DOWNLOADS_TABS.some((tab) => tab === value);

/**
 * The Downloads page: everything Valence has sent to a download client, moving as it downloads, what
 * each connected Radarr, Sonarr and Lidarr has in its own queue, the clients themselves, and when a
 * download is given up on.
 *
 * The queue is read once and then kept up to date by the live connection. Holding that open is also
 * what tells the requests service somebody is watching, so the clients are asked every couple of
 * seconds only while this page is on screen.
 *
 * Whatever the server said went wrong is shown above the tables rather than swallowed, and both are
 * read again after anything is done so what they show is what the service now holds.
 */
const DownloadsPanel = () => {
  const cache = useQueryClient();
  const queue = useQuery(requestsQueries.downloadQueue());
  const clients = useQuery(requestsQueries.downloadClients());
  const [tab, setTab] = useState<DownloadsTab>("queue");
  const [editing, setEditing] = useState<DownloadClient | null>(null);
  const [isAdding, setIsAdding] = useState(false);

  useAdminCommand("addDownloadClient", () => {
    setIsAdding(true);
  });
  const [removingClient, setRemovingClient] = useState<DownloadClient | null>(null);
  const [removing, setRemoving] = useState<readonly QueuedDownload[]>(NO_DOWNLOADS);
  const [chosenIds, setChosenIds] = useState<ReadonlySet<string>>(new Set());
  const [busyIds, setBusyIds] = useState<ReadonlySet<string>>(new Set());
  const [testingId, setTestingId] = useState<string | null>(null);
  const isShown = usePageIsShown();
  const [busyId, setBusyId] = useState<string | null>(null);
  const libraries = useQuery(libraryQueries.all());
  const ownLibraries = useMemo(
    () =>
      (libraries.data ?? NO_LIBRARIES).filter(
        (library) => (library.linkedServerId ?? null) === null,
      ),
    [libraries.data],
  );
  const [problem, setProblem] = useState<string | null>(null);
  const apps = useQuery(requestsQueries.arrApps());
  const hasFulfillingApps = (apps.data ?? []).some((app) => app.kind !== "prowlarr");
  const arrQueue = useQuery(requestsQueries.arrQueue(tab === "apps"));

  useEffect(() => {
    if (!isShown) {
      return;
    }

    void cache.invalidateQueries({ queryKey: requestsQueries.downloadQueue().queryKey });

    return watchDownloadQueue((next) => {
      cache.setQueryData(requestsQueries.downloadQueue().queryKey, next);
    });
  }, [cache, isShown]);

  const reread = useCallback(
    () =>
      Promise.all([
        cache.invalidateQueries({ queryKey: requestsQueries.downloadClients().queryKey }),
        cache.invalidateQueries({ queryKey: requestsQueries.downloadQueue().queryKey }),
      ]),
    [cache],
  );

  const act = useCallback(
    (
      download: QueuedDownload,
      doing: (id: string) => Promise<{ refusal: { message: string } | null }>,
      done: string,
    ) => {
      setBusyId(download.id);
      setProblem(null);

      void doing(download.id)
        .then(({ refusal }) => {
          tellOutcome(done, failureOfRefusal(refusal));
          setProblem(refusal?.message ?? null);
        })
        .then(reread)
        .finally(() => {
          setBusyId(null);
        });
    },
    [reread],
  );

  const actOnMany = useCallback(
    (
      downloads: readonly QueuedDownload[],
      doing: (id: string) => Promise<{ refusal: { message: string } | null }>,
      done: string,
    ) => {
      if (downloads.length === 0) {
        return;
      }

      setBusyIds(new Set(downloads.map((download) => download.id)));
      setProblem(null);

      void Promise.all(downloads.map((download) => doing(download.id)))
        .then((answers) => {
          const refusal = answers.find((answer) => answer.refusal !== null)?.refusal ?? null;

          tellOutcome(done, failureOfRefusal(refusal));
          setProblem(refusal?.message ?? null);
        })
        .then(reread)
        .finally(() => {
          setBusyIds(new Set());
        });
    },
    [reread],
  );

  const pause = useCallback(
    (download: QueuedDownload) => {
      act(
        download,
        pauseQueuedDownload,
        t("screens.adminArea.downloadsPanel.pausedTitle", { title: download.title }),
      );
    },
    [act],
  );

  const file = useCallback(
    (download: QueuedDownload, libraryId?: string) => {
      act(
        download,
        (id) => fileQueuedDownload(id, libraryId),
        t("screens.adminArea.downloadsPanel.titleWillBeImportedAsSoonAsItCan", {
          title: download.title,
        }),
      );
    },
    [act],
  );

  const resume = useCallback(
    (download: QueuedDownload) => {
      act(
        download,
        resumeQueuedDownload,
        t("screens.adminArea.downloadsPanel.resumedTitle", { title: download.title }),
      );
    },
    [act],
  );

  const test = useCallback(
    (client: DownloadClient) => {
      setTestingId(client.id);
      setProblem(null);

      void testDownloadClient(client.id)
        .then(({ value, refusal }) => {
          const problem = value?.isWorking === false ? translateMessageIfAny(value.problem) : null;
          const failure =
            refusal?.message ??
            (value?.isWorking === false
              ? problem === null
                ? t("screens.adminArea.downloadsPanel.nameDidNotAnswer", { name: client.name })
                : t("screens.adminArea.downloadsPanel.nameProblem", {
                    name: client.name,
                    problem,
                  })
              : null);

          tellOutcome(t("common.nameAnswered", { name: client.name }), failure);
          setProblem(failure);
        })
        .then(reread)
        .finally(() => {
          setTestingId(null);
        });
    },
    [reread],
  );

  const switchOnOrOff = useCallback(
    (client: DownloadClient) => {
      setProblem(null);

      void changeDownloadClient(client.id, { isEnabled: !client.isEnabled })
        .then(({ refusal }) => {
          tellOutcome(
            client.isEnabled
              ? t("common.turnedOffName", { name: client.name })
              : t("common.turnedOnName", { name: client.name }),
            failureOfRefusal(refusal),
          );
          setProblem(refusal?.message ?? null);
        })
        .then(reread);
    },
    [reread],
  );

  const readings = queue.data?.clients ?? [];
  const reachable = readings.filter((reading) => reading.isEnabled && reading.isReachable);
  const total =
    reachable.length === 0
      ? null
      : describeSpeeds(
          reachable.reduce((sum, reading) => sum + (reading.downloadBytesPerSecond ?? 0), 0),
          reachable.some((reading) => reading.uploadBytesPerSecond !== null)
            ? reachable.reduce((sum, reading) => sum + (reading.uploadBytesPerSecond ?? 0), 0)
            : null,
        );
  const downloads = queue.data?.downloads ?? NO_DOWNLOADS;
  const chosen = useMemo(
    () => downloads.filter((download) => chosenIds.has(download.id)),
    [downloads, chosenIds],
  );
  const keepsFinishedFiles =
    removing.length > 0 &&
    removing.every(
      (download) =>
        download.state === "done" &&
        readings.find((reading) => reading.id === download.clientId)?.kind === "nzbget",
    );

  return (
    <Tabs
      value={tab}
      onValueChange={(next) => {
        if (isDownloadsTab(next)) {
          setTab(next);
        }
      }}
    >
      <Card
        title={t("common.downloads")}
        padding="none"
        actions={
          <>
            {total === null ? null : (
              <span className="text-xs tabular-nums text-muted last:pe-3">{total}</span>
            )}

            {tab !== "clients" ? null : (
              <PanelCardAction
                icon={PlusFilledIcon}
                onClick={() => {
                  setIsAdding(true);
                }}
              >
                {t("common.addADownloadClient")}
              </PanelCardAction>
            )}
          </>
        }
        tabs={
          <TabList
            label={t("screens.adminArea.downloadsPanel.whatToShowAboutDownloads")}
            look="underline"
            size="sm"
          >
            <Tab value="queue">{t("common.queue")}</Tab>
            {hasFulfillingApps ? (
              <Tab value="apps">{t("screens.adminArea.arrAppsPanel.connectedApps")}</Tab>
            ) : null}
            <Tab value="clients">{t("screens.adminArea.downloadsPanel.clients")}</Tab>
            <Tab value="rules">{t("screens.adminArea.downloadsPanel.rules")}</Tab>
          </TabList>
        }
      >
        <DownloadClientDialog
          isOpen={isAdding || editing !== null}
          client={editing}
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
            removingClient === null
              ? t("screens.adminArea.downloadsPanel.removeThisClient")
              : t("common.removeName", { name: removingClient.name })
          }
          detail={t("screens.adminArea.downloadsPanel.nothingWillBeSentToIt")}
          confirmLabel={t("common.forget")}
          destructive
          open={removingClient !== null}
          onOpenChange={(open) => {
            if (!open) {
              setRemovingClient(null);
            }
          }}
          onConfirm={() => {
            const gone = removingClient;

            setRemovingClient(null);

            if (gone !== null) {
              void removeDownloadClient(gone.id)
                .then((refusal) => {
                  tellOutcome(
                    t("common.removedName", { name: gone.name }),
                    failureOfRefusal(refusal),
                  );
                  setProblem(refusal?.message ?? null);
                })
                .then(reread);
            }
          }}
        />

        <RemoveDownloadDialog
          downloads={removing}
          keepsFinishedFiles={keepsFinishedFiles}
          onClose={() => {
            setRemoving(NO_DOWNLOADS);
          }}
          onConfirm={(deleteData) => {
            const gone = removing;
            const [one] = gone;

            setRemoving(NO_DOWNLOADS);

            if (gone.length === 1 && one !== undefined) {
              act(
                one,
                async (id) => ({ refusal: await removeQueuedDownload(id, deleteData) }),
                t("screens.adminArea.downloadsPanel.removedTitle", { title: one.title }),
              );

              return;
            }

            setChosenIds(new Set());
            actOnMany(
              gone,
              async (id) => ({ refusal: await removeQueuedDownload(id, deleteData) }),
              t("screens.adminArea.downloadsPanel.removedCount", { count: gone.length }),
            );
          }}
        />

        {problem === null ? null : (
          <p role="alert" className="px-4 pt-3 text-sm text-error">
            {problem}
          </p>
        )}

        <TabPanel value="queue">
          {queue.isError ? (
            <ErrorState
              tryAgainLabel={t("common.tryAgain")}
              size="compact"
              title={t("screens.adminArea.downloadsPanel.theDownloadsCouldNotBeRead")}
              tryingAgain={queue.isFetching}
              onTryAgain={() => {
                void queue.refetch();
              }}
            />
          ) : queue.isPending ? (
            <Spinner center="area" label={t("common.readingTheDownloads")} size="sm" />
          ) : (
            <DownloadQueueTable
              fillsScreen
              downloads={queue.data.downloads}
              libraries={ownLibraries}
              busyId={busyId}
              busyIds={busyIds}
              chosen={chosenIds}
              onChosenChange={setChosenIds}
              {...(chosen.length === 0
                ? {}
                : {
                    toolbar: (
                      <ChosenDownloadsBar
                        total={downloads.length}
                        chosen={chosen}
                        isBusy={busyIds.size > 0}
                        onPause={() => {
                          const pausing = chosen.filter(
                            (download) => download.canPause && PAUSABLE_STATES.has(download.state),
                          );

                          actOnMany(
                            pausing,
                            pauseQueuedDownload,
                            t("screens.adminArea.downloadsPanel.pausedCount", {
                              count: pausing.length,
                            }),
                          );
                        }}
                        onResume={() => {
                          const resuming = chosen.filter(
                            (download) => download.canPause && download.state === "paused",
                          );

                          actOnMany(
                            resuming,
                            resumeQueuedDownload,
                            t("screens.adminArea.downloadsPanel.resumedCount", {
                              count: resuming.length,
                            }),
                          );
                        }}
                        onRemove={() => {
                          setRemoving(chosen);
                        }}
                        onClear={() => {
                          setChosenIds(new Set());
                        }}
                      />
                    ),
                  })}
              onFile={file}
              onPause={pause}
              onResume={resume}
              onRemove={(download) => {
                setRemoving([download]);
              }}
            />
          )}
        </TabPanel>

        <TabPanel value="apps">
          {arrQueue.isError ? (
            <ErrorState
              tryAgainLabel={t("common.tryAgain")}
              size="compact"
              title={t("screens.adminArea.downloadsPanel.theConnectedAppsQueuesCouldNot")}
              tryingAgain={arrQueue.isFetching}
              onTryAgain={() => {
                void arrQueue.refetch();
              }}
            />
          ) : arrQueue.isPending ? (
            <Spinner
              center="area"
              label={t("screens.adminArea.downloadsPanel.readingTheConnectedAppsQueues")}
              size="sm"
            />
          ) : (
            <ArrQueueTable queue={arrQueue.data} />
          )}
        </TabPanel>

        <TabPanel value="clients">
          {clients.isError ? (
            <ErrorState
              tryAgainLabel={t("common.tryAgain")}
              size="compact"
              title={t("screens.adminArea.downloadsPanel.theDownloadClientsCouldNotBeRead")}
              tryingAgain={clients.isFetching}
              onTryAgain={() => {
                void clients.refetch();
              }}
            />
          ) : clients.isPending ? (
            <Spinner
              center="area"
              label={t("screens.adminArea.downloadsPanel.readingTheDownloadClients")}
              size="sm"
            />
          ) : (
            <DownloadClientsTable
              clients={clients.data}
              readings={readings}
              testingId={testingId}
              onChange={setEditing}
              onTest={test}
              onSwitch={switchOnOrOff}
              onRemove={setRemovingClient}
            />
          )}
        </TabPanel>

        <TabPanel value="rules">
          <GiveUpRulesList />
          <MusicSourcesList />
        </TabPanel>
      </Card>
    </Tabs>
  );
};

DownloadsPanel.displayName = "DownloadsPanel";

export { DownloadsPanel };
