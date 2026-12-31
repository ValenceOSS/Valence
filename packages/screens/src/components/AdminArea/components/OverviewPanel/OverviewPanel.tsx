import { namesOfSession } from "@ValenceScreens/devices/namesOfSession";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { DashboardRegion } from "@ValenceScreens/components/DashboardRegion/DashboardRegion";
import { WhatsNewCard } from "@ValenceScreens/components/AdminArea/components/WhatsNewCard/WhatsNewCard";
import { MostWatchedList } from "@ValenceScreens/components/AdminArea/components/MostWatchedList/MostWatchedList";
import { PlaybackModeShare } from "@ValenceScreens/components/AdminArea/components/PlaybackModeShare/PlaybackModeShare";
import { useStatistics } from "@ValenceScreens/admin/useStatistics";
import { nameOfSession } from "@ValenceScreens/admin/nameOfSession";
import {
  Clock as ClockIcon,
  Folder as FolderIcon,
  Terminal as TerminalIcon,
  Tv as TvIcon,
} from "@keyline-icons/react/fill";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { DataTable } from "@ValenceLabs/core/components/DataTable/DataTable";
import { describeLogTime } from "@ValenceClient/admin/describeLogTime";
import type { LogRecord } from "@ValenceContracts/schemas/Log";
import type { DataTableColumn } from "@ValenceLabs/core/components/DataTable/DataTable.types";
import { EmptyState } from "@ValenceLabs/core/components/EmptyState/EmptyState";
import { measureStorage } from "@ValenceClient/admin/fetchAdmin";
import type { ActiveSession, Monitor } from "@ValenceClient/admin/fetchAdmin";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { RefreshCw as RefreshIcon } from "@keyline-icons/react";
import type { Library } from "@ValenceContracts/schemas/Library";
import { LIBRARY_KIND_NAMES } from "@ValenceScreens/components/AdminArea/LIBRARY_KIND_NAMES";
import { FormattedNumber } from "@ValenceLabs/core/components/FormattedNumber/FormattedNumber";
import { LogLevelBadge } from "@ValenceScreens/components/LogLevelBadge/LogLevelBadge";
import { adminQueries } from "@ValenceClient/query/adminQueries";
import { requestsQueries } from "@ValenceClient/query/requestsQueries";
import { incomingDownloads } from "@ValenceClient/requests/incomingDownloads";
import { DiskUsageCard } from "@ValenceScreens/components/AdminArea/components/OverviewPanel/components/DiskUsageCard/DiskUsageCard";
import { StorageInfo } from "@ValenceScreens/components/AdminArea/components/OverviewPanel/components/StorageInfo/StorageInfo";
import { CacheBreakdown } from "@ValenceScreens/components/AdminArea/components/CacheBreakdown/CacheBreakdown";
import { LoadRangeToggle } from "@ValenceScreens/components/AdminArea/components/OverviewPanel/components/LoadRangeToggle/LoadRangeToggle";
import { LoadChart } from "@ValenceScreens/components/AdminArea/components/OverviewPanel/components/LoadChart/LoadChart";
import { describeSince } from "@ValenceScreens/components/AdminArea/describeSince";
import { describeQueueKind } from "@ValenceScreens/components/AdminArea/describeQueueKind";
import type { LoadRange } from "@ValenceScreens/components/AdminArea/components/OverviewPanel/components/LoadRangeToggle/LoadRangeToggle.types";
import type { OverviewPanelProps } from "@ValenceScreens/components/AdminArea/components/OverviewPanel/OverviewPanel.types";
import type { OverviewReading } from "@ValenceScreens/components/AdminArea/components/OverviewPanel/OverviewReading.types";
import { describeJobStatus } from "@ValenceScreens/status/describeJobStatus";
import { useTicking } from "@ValenceScreens/clock/useTicking";
import { A_CAPTION_AGES_EVERY } from "@ValenceScreens/clock/A_CAPTION_AGES_EVERY";
import { STATUS_BADGE_TONES } from "@ValenceScreens/requests/STATUS_BADGE_TONES";
import { t } from "@ValenceI18n/t";

const RECENT_LOGS_EVERY_MS = 10_000;
const DOWNLOADS_EVERY_MS = 30_000;

const NOTHING_TO_READ: OverviewReading = { libraries: false, sessions: false, monitor: false };

type RunningJob = Monitor["queue"]["jobs"][number];

/**
 * The state of the server at a glance: what needs a person, what is being watched, what the machine
 * is doing, what the libraries hold, and what is on the disk. Everything here is a summary with a
 * way through to the panel that can act on it, so the dashboard answers "is anything wrong" without
 * trying to be the place anything is fixed.
 *
 * @param overview - What the server reports about itself, or null before it has answered.
 * @param monitor - The latest readings, or null before any have arrived.
 * @param libraries - The libraries configured, of which only this server's own are listed.
 * @param sessions - What is being watched at the moment.
 * @param stillReading - Which of the libraries, the sessions and the readings have not arrived for
 *   the first time yet, so none of them is said to be empty before it has.
 * @param readings - The readings taken while the page has been open, for the last minute's chart.
 * @param onOpenLibrary - Called with a library chosen from the disk or the library list, to open it.
 * @param onOpenPanel - Called with the panel to open.
 */
const OverviewPanel = ({
  overview,
  monitor,
  libraries,
  sessions,
  stillReading = NOTHING_TO_READ,
  readings,
  onOpenPanel,
  onOpenLibrary,
}: OverviewPanelProps) => {
  const week = useStatistics("week");
  const [loadRange, setLoadRange] = useState<LoadRange>("7d");
  const [isCounting, setIsCounting] = useState(false);
  const own = libraries.filter((library) => (library.linkedServerId ?? null) === null);

  const askedLoadHistory = useQuery({
    ...adminQueries.resourceHistory("7d"),
    enabled: loadRange !== "minute",
  });

  const rangeSamples = useMemo(
    () => (loadRange === "minute" ? [] : (askedLoadHistory.data ?? [])),
    [loadRange, askedLoadHistory.data],
  );

  const now = useTicking(A_CAPTION_AGES_EVERY);
  const watching = sessions.filter(
    (session) =>
      session.playback !== null ||
      session.listening !== null ||
      session.bookListening !== null ||
      session.reading !== null,
  );
  const running = (monitor?.queue.jobs ?? []).filter((job) => job.state === "running");
  const waiting = monitor?.queue.queued ?? 0;

  const recentLogs = useQuery({
    ...adminQueries.logs({ levels: ["warn", "error"], sort: "newest", limit: 15 }),
    refetchInterval: RECENT_LOGS_EVERY_MS,
  });

  const askedRequests = useQuery(requestsQueries.availability());
  const askedDownloads = useQuery({
    ...requestsQueries.downloadQueue(),
    enabled: askedRequests.data?.isEnabled ?? false,
    refetchInterval: DOWNLOADS_EVERY_MS,
  });

  const logColumns = useMemo(
    (): DataTableColumn<LogRecord>[] => [
      {
        id: "time",
        header: t("common.time"),
        accessorFn: (record) => record.atMs,
        cell: ({ row }) => (
          <span className="font-mono text-xs tabular-nums text-muted">
            {describeLogTime(row.original.atMs)}
          </span>
        ),
      },
      {
        id: "level",
        meta: { hidesOnPhones: true },
        header: t("screens.logDetailDialog.level"),
        accessorFn: (record) => record.level,
        cell: ({ row }) => <LogLevelBadge level={row.original.level} />,
      },
      {
        id: "source",
        meta: { hidesOnPhones: true },
        header: t("common.source"),
        accessorFn: (record) => record.source,
        cell: ({ getValue }) => (
          <span className="font-mono text-xs text-muted">{String(getValue())}</span>
        ),
      },
      {
        id: "message",
        header: t("screens.adminArea.sessionCard.message"),
        accessorFn: (record) => record.message,
        cell: ({ getValue }) => (
          <span className="block truncate font-mono text-xs text-text">{String(getValue())}</span>
        ),
      },
    ],
    [],
  );

  const sessionColumns = useMemo(
    (): DataTableColumn<ActiveSession>[] => [
      {
        id: "title",
        header: t("screens.adminArea.overviewPanel.whatIsOn"),
        accessorFn: (session) =>
          session.playback?.mediaTitle ??
          session.listening?.title ??
          session.bookListening?.title ??
          session.reading?.title ??
          "",
        cell: ({ getValue }) => <span className="truncate text-text">{String(getValue())}</span>,
      },
      {
        id: "who",
        header: t("screens.adminArea.overviewPanel.whoAndWhere"),
        accessorFn: (session) => `${nameOfSession(session)} · ${namesOfSession(session).device}`,
        cell: ({ getValue }) => <span className="truncate text-muted">{String(getValue())}</span>,
      },
      {
        id: "delivery",
        header: t("screens.adminArea.overviewPanel.how"),
        accessorFn: (session) =>
          session.reading !== null && session.bookListening === null
            ? t("common.reading")
            : session.playback?.mode === "transcode" || session.listening?.delivery === "encoded"
              ? t("common.transcode")
              : t("common.direct"),
        cell: ({ getValue }) => <Badge size="sm">{String(getValue())}</Badge>,
      },
    ],
    [],
  );

  const jobColumns = useMemo(
    (): DataTableColumn<RunningJob>[] => [
      {
        id: "subject",
        header: t("screens.adminArea.overviewPanel.whatIsOn"),
        accessorFn: (job) => job.subject,
        cell: ({ getValue }) => <span className="truncate text-text">{String(getValue())}</span>,
      },
      {
        id: "kind",
        header: t("screens.adminArea.overviewPanel.kindOfWork"),
        accessorFn: (job) => describeQueueKind(job.kind),
        cell: ({ getValue }) => <span className="truncate text-muted">{String(getValue())}</span>,
      },
      {
        id: "status",
        header: t("screens.adminArea.overviewPanel.how"),
        accessorFn: () => describeJobStatus("running").label,
        cell: () => (
          <Badge size="sm" tone={STATUS_BADGE_TONES[describeJobStatus("running").tone]}>
            {describeJobStatus("running").label}
          </Badge>
        ),
      },
    ],
    [],
  );

  const libraryColumns = useMemo(
    (): DataTableColumn<Library>[] => [
      {
        id: "name",
        header: t("common.name"),
        accessorFn: (library) => library.name,
        cell: ({ row }) => (
          <span className="flex min-w-0 items-center gap-2">
            <span className="truncate text-text">{row.original.name}</span>
            {LIBRARY_KIND_NAMES[row.original.kind].label.toLowerCase() ===
            row.original.name.toLowerCase() ? null : (
              <span className="shrink-0 text-xs text-muted">
                {LIBRARY_KIND_NAMES[row.original.kind].label}
              </span>
            )}
          </span>
        ),
      },
      {
        id: "scanned",
        meta: { hidesOnPhones: true },
        header: t("screens.adminArea.librariesPanel.lastRead"),
        accessorFn: (library) => describeSince(library.lastScannedAt, now),
        cell: ({ getValue }) => <span className="text-muted">{String(getValue())}</span>,
      },
      {
        id: "items",
        header: t("common.items"),
        accessorFn: (library) => library.itemCount,
        cell: ({ row }) => (
          <span className="tabular-nums text-muted">
            <FormattedNumber value={row.original.itemCount} />
          </span>
        ),
      },
    ],
    [now],
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <DashboardRegion
          title={t("screens.adminArea.overviewPanel.serverLoad")}
          className="sm:col-span-2 lg:col-span-2"
          actions={<LoadRangeToggle value={loadRange} onChange={setLoadRange} />}
        >
          <LoadChart
            readings={loadRange === "minute" ? readings : rangeSamples}
            range={loadRange}
          />
        </DashboardRegion>

        <DashboardRegion
          title={t("screens.adminArea.overviewPanel.diskUsage")}
          actions={
            <>
              <Button
                variant="ghost"
                size="xs"
                icon={RefreshIcon}
                label={t("screens.adminArea.overviewPanel.diskUsageCard.rescan")}
                loading={isCounting}
                onClick={() => {
                  setIsCounting(true);
                  void measureStorage().finally(() => {
                    setIsCounting(false);
                  });
                }}
              />
              <Button
                variant="secondary"
                size="xs"
                onClick={() => {
                  onOpenPanel("libraries");
                }}
              >
                {t("common.manage")}
              </Button>
            </>
          }
          className="sm:col-span-2 lg:col-span-2"
        >
          {stillReading.libraries ? (
            <Spinner center="area" size="sm" label={t("common.readingTheLibraries")} />
          ) : (
            <DiskUsageCard
              disks={monitor?.resources.disks ?? []}
              libraries={own}
              cache={monitor?.cache ?? null}
              artefactRoot={monitor?.resources.artefacts?.root ?? null}
              artwork={overview?.artwork ?? null}
              bookPages={overview?.bookPages ?? null}
              {...(onOpenLibrary === undefined ? {} : { onOpenLibrary })}
            />
          )}
        </DashboardRegion>

        <DashboardRegion
          isFlush
          title={t("screens.adminArea.overviewPanel.activeNow")}
          action={t("screens.adminArea.overviewPanel.allSessions")}
          onAction={() => {
            onOpenPanel("activity");
          }}
        >
          {stillReading.sessions ? (
            <Spinner center="area" size="sm" label={t("common.loading")} />
          ) : watching.length === 0 ? (
            <EmptyState
              size="compact"
              icon={TvIcon}
              title={t("screens.adminArea.overviewPanel.nobodyIsWatchingListeningOrReading")}
            />
          ) : (
            <DataTable
              label={t("screens.adminArea.overviewPanel.activeNow")}
              columns={sessionColumns}
              rows={watching}
              getRowId={(session) => session.clientId}
              height="short"
            />
          )}
        </DashboardRegion>

        <DashboardRegion
          isFlush
          title={t("screens.adminArea.overviewPanel.runningNow")}
          action={t("screens.adminArea.overviewPanel.allJobs")}
          onAction={() => {
            onOpenPanel("jobs");
          }}
        >
          {stillReading.monitor ? (
            <Spinner center="area" size="sm" label={t("common.loading")} />
          ) : running.length === 0 ? (
            <EmptyState
              size="compact"
              icon={ClockIcon}
              title={t("screens.adminArea.overviewPanel.nothingIsRunning")}
              {...(waiting === 0
                ? {}
                : {
                    detail: t("screens.adminArea.overviewPanel.nothingRunningWaiting", {
                      waiting: waiting.toLocaleString(),
                    }),
                  })}
            />
          ) : (
            <DataTable
              label={t("screens.adminArea.overviewPanel.runningNow")}
              columns={jobColumns}
              rows={running}
              getRowId={(job) => job.id.toString()}
              height="short"
            />
          )}
        </DashboardRegion>

        <DashboardRegion
          isFlush
          title={t("common.libraries")}
          className="sm:col-span-2 lg:col-span-2"
          action={t("common.manage")}
          onAction={() => {
            onOpenPanel("libraries");
          }}
        >
          {stillReading.libraries ? (
            <Spinner center="area" size="sm" label={t("common.readingTheLibraries")} />
          ) : own.length === 0 ? (
            <EmptyState size="compact" icon={FolderIcon} title={t("common.noLibrariesYet")} />
          ) : (
            <DataTable
              label={t("common.libraries")}
              columns={libraryColumns}
              rows={own}
              {...(onOpenLibrary === undefined
                ? {}
                : {
                    onChooseRow: (library: Library) => {
                      onOpenLibrary(library.id);
                    },
                  })}
              getRowId={(library) => library.id}
              height="short"
            />
          )}
        </DashboardRegion>

        <DashboardRegion
          title={t("screens.adminArea.statisticsPanel.howThingsPlayed")}
          action={t("common.statistics")}
          onAction={() => {
            onOpenPanel("statistics");
          }}
          className="sm:col-span-1 lg:col-span-1"
        >
          {week.isLoadingError ? (
            <p className="text-sm text-muted">
              {t("screens.adminArea.statisticsPanel.theStatisticsCouldNotBeRead")}
            </p>
          ) : week.isPending ? (
            <Spinner
              center="area"
              size="sm"
              label={t("screens.adminArea.statisticsPanel.readingTheStatistics")}
            />
          ) : (
            <PlaybackModeShare modes={week.data.modes} />
          )}
        </DashboardRegion>

        <DashboardRegion
          title={t("screens.adminArea.mostWatchedList.mostWatched")}
          action={t("common.statistics")}
          onAction={() => {
            onOpenPanel("statistics");
          }}
          className="sm:col-span-1 lg:col-span-1"
        >
          {week.isLoadingError ? (
            <p className="text-sm text-muted">
              {t("screens.adminArea.statisticsPanel.theStatisticsCouldNotBeRead")}
            </p>
          ) : week.isPending ? (
            <Spinner
              center="area"
              size="sm"
              label={t("screens.adminArea.statisticsPanel.readingTheStatistics")}
            />
          ) : (
            <MostWatchedList titles={week.data.topTitles} limit={6} />
          )}
        </DashboardRegion>

        <div className="sm:col-span-2 lg:col-span-2">
          <WhatsNewCard
            libraries={own}
            isReadingLibraries={stillReading.libraries}
            onOpenPanel={onOpenPanel}
          />
        </div>

        <DashboardRegion
          title={t("screens.adminArea.overviewPanel.storageValenceIsUsing")}
          className="sm:col-span-2 lg:col-span-2"
          actions={
            <StorageInfo
              cache={monitor?.cache ?? null}
              artwork={overview?.artwork ?? null}
              bookPages={overview?.bookPages ?? null}
              libraryBytes={overview?.library.bytes ?? null}
            />
          }
        >
          <CacheBreakdown
            cache={monitor?.cache ?? null}
            artwork={overview?.artwork ?? null}
            bookPages={overview?.bookPages ?? null}
            liveSessions={monitor?.sessions ?? 0}
            library={
              overview === null
                ? null
                : {
                    bytes: overview.library.bytes,
                    itemCount: overview.library.itemCount,
                  }
            }
            incoming={
              askedDownloads.data === undefined
                ? null
                : incomingDownloads(askedDownloads.data.downloads)
            }
          />
        </DashboardRegion>

        <DashboardRegion
          title={t("screens.adminArea.overviewPanel.recentWarnings")}
          action={t("screens.adminArea.overviewPanel.allLogs")}
          onAction={() => {
            onOpenPanel("jobs");
          }}
          isFlush
          fitsItsRow
          className="sm:col-span-2 lg:col-span-2"
        >
          {recentLogs.isLoadingError ? (
            <p className="p-4 text-sm text-muted">
              {t("screens.adminArea.overviewPanel.theLogsCouldNotBeRead")}
            </p>
          ) : recentLogs.isPending ? (
            <Spinner center="area" size="sm" label={t("common.loading")} />
          ) : recentLogs.data.records.length === 0 ? (
            <EmptyState
              size="compact"
              icon={TerminalIcon}
              title={t("screens.observabilityPage.logExplorer.noLogLinesMatchThis")}
            />
          ) : (
            <DataTable
              label={t("screens.adminArea.overviewPanel.recentLogs")}
              columns={logColumns}
              rows={recentLogs.data.records}
              getRowId={(record) => record.id}
              height="fill"
            />
          )}
        </DashboardRegion>
      </div>
    </div>
  );
};

OverviewPanel.displayName = "OverviewPanel";

export { OverviewPanel };
