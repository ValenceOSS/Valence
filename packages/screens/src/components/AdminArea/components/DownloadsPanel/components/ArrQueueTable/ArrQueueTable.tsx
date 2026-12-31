import { DownloadProgress } from "@ValenceScreens/components/AdminArea/components/DownloadsPanel/components/DownloadProgress/DownloadProgress";
import { useMemo } from "react";
import { translateMessage } from "@ValenceI18n/translateMessage";
import { t } from "@ValenceI18n/t";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { DataTable } from "@ValenceLabs/core/components/DataTable/DataTable";
import { docsFor } from "@ValenceCore/functions/docsFor";
import { FormattedBytes } from "@ValenceScreens/components/FormattedBytes/FormattedBytes";
import { HowToFix } from "@ValenceScreens/components/HowToFix/HowToFix";
import { Sentence } from "@ValenceScreens/components/Sentence/Sentence";
import { describeTimeLeft } from "@ValenceScreens/components/AdminArea/components/DownloadsPanel/describeTimeLeft";
import type { DataTableColumn } from "@ValenceLabs/core/components/DataTable/DataTable.types";
import type { ArrQueueItem } from "@ValenceContracts/schemas/ArrApp";
import type { ArrQueueTableProps } from "@ValenceScreens/components/AdminArea/components/DownloadsPanel/components/ArrQueueTable/ArrQueueTable.types";

/**
 * What each connected Radarr, Sonarr and Lidarr has downloading, read-only beside Valence's own
 * queue: its title and which app and client it is in, how far along it is and how big, how long it
 * has left, and its status in the app's own words — with any app that could not be asked named
 * above the table.
 *
 * @param queue - Each app, and everything in its queue.
 */
const ArrQueueTable = ({ queue }: ArrQueueTableProps) => {
  const apps = useMemo(() => new Map(queue.apps.map((app) => [app.id, app])), [queue.apps]);
  const silent = queue.apps.filter((app) => app.problem !== null);

  const columns = useMemo<DataTableColumn<ArrQueueItem>[]>(
    () => [
      {
        id: "title",
        header: t("common.title"),
        accessorFn: (item) => item.title,
        cell: ({ row }) => {
          const app = apps.get(row.original.appId);

          return (
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="truncate font-medium text-text">{row.original.title}</span>

              <span className="flex flex-wrap items-center gap-2">
                {app === undefined ? null : <Badge size="sm">{app.name}</Badge>}

                {row.original.downloadClient === null ? null : (
                  <span className="text-xs text-muted">{row.original.downloadClient}</span>
                )}
              </span>
            </span>
          );
        },
      },
      {
        id: "progress",
        header: t("common.progress"),
        meta: { width: "w-px" },
        accessorFn: (item) => item.progress,
        cell: ({ row }) => {
          const { sizeBytes, leftBytes } = row.original;

          return (
            <DownloadProgress title={row.original.title} progress={row.original.progress}>
              {sizeBytes === null ? null : leftBytes === null ? (
                <FormattedBytes bytes={sizeBytes} />
              ) : (
                <Sentence
                  words="screens.downloadsPanel.downloadQueueTable.doneOfSize"
                  fillings={{
                    done: <FormattedBytes bytes={Math.max(0, sizeBytes - leftBytes)} />,
                    size: <FormattedBytes bytes={sizeBytes} />,
                  }}
                />
              )}
            </DownloadProgress>
          );
        },
      },
      {
        id: "left",
        meta: { hidesOnPhones: true },
        header: t("common.timeLeft"),
        accessorFn: (item) => item.secondsLeft ?? Number.MAX_SAFE_INTEGER,
        cell: ({ row }) => (
          <span className="text-xs tabular-nums text-muted">
            {row.original.secondsLeft === null ? "—" : describeTimeLeft(row.original.secondsLeft)}
          </span>
        ),
      },
      {
        id: "status",
        header: t("common.state"),
        accessorFn: (item) => item.status,
        cell: ({ row }) => (
          <span className="flex min-w-0 flex-col items-start gap-1">
            <Badge size="sm" tone={row.original.problem === null ? "quiet" : "warning"}>
              {row.original.status}
            </Badge>

            {row.original.problem === null ? null : (
              <span className="text-xs text-muted">{translateMessage(row.original.problem)}</span>
            )}
          </span>
        ),
      },
    ],
    [apps],
  );

  return (
    <div className="flex flex-col">
      {silent.map((app) => (
        <p
          key={app.id}
          role="alert"
          className="flex items-center gap-2 px-4 pt-3 text-sm text-error"
        >
          {t("screens.adminArea.downloadsPanel.nameProblem", {
            name: app.name,
            problem: app.problem === null ? "" : translateMessage(app.problem),
          })}

          <HowToFix href={docsFor(app.problemCode)} />
        </p>
      ))}

      <DataTable
        height="fill"
        label={t("screens.downloadsPanel.arrQueueTable.whatTheConnectedAppsAreDownloading")}
        columns={columns}
        rows={[...queue.items]}
        getRowId={(item) => `${item.appId}:${item.id.toString()}`}
        empty={
          queue.apps.length === 0
            ? t("screens.downloadsPanel.arrQueueTable.noRadarrSonarrOrLidarrIs")
            : t("screens.downloadsPanel.arrQueueTable.nothingIsDownloadingInTheConnected")
        }
      />
    </div>
  );
};

ArrQueueTable.displayName = "ArrQueueTable";

export { ArrQueueTable };
