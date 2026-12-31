import { StateWithReason } from "@ValenceScreens/components/AdminArea/components/StateWithReason/StateWithReason";
import { groupedMenuColumn } from "@ValenceScreens/components/GroupedMenu/groupedMenuColumn";
import { useMemo } from "react";
import {
  Bin as BinFilledIcon,
  Pen as PenFilledIcon,
  Plug as PlugFilledIcon,
  ToggleOff as ToggleOffIcon,
  ToggleOn as ToggleOnIcon,
} from "@keyline-icons/react/fill";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { DataTable } from "@ValenceLabs/core/components/DataTable/DataTable";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { describeClientState } from "@ValenceScreens/components/AdminArea/components/DownloadsPanel/describeClientState";
import { ReadoutLines } from "@ValenceScreens/components/AdminArea/components/DownloadsPanel/components/ReadoutLines/ReadoutLines";
import { speedsOf } from "@ValenceScreens/components/AdminArea/components/DownloadsPanel/speedsOf";
import { IconTile } from "@ValenceScreens/components/IconTile/IconTile";
import { DOWNLOAD_CLIENT_LOOKS } from "@ValenceScreens/components/AdminArea/DOWNLOAD_CLIENT_LOOKS";
import type { DataTableColumn } from "@ValenceLabs/core/components/DataTable/DataTable.types";
import type { DownloadClient } from "@ValenceContracts/schemas/DownloadClient";
import type { DownloadClientsTableProps } from "@ValenceScreens/components/AdminArea/components/DownloadsPanel/components/DownloadClientsTable/DownloadClientsTable.types";
import { t } from "@ValenceI18n/t";

/**
 * Every download client, in the order releases are offered to them, set out the way the libraries
 * are: each starts with its client's mark or icon, with its name, and where it is beneath. Then
 * whether it answers, with why not a press away, how fast it is going altogether, a button to test
 * it, and the things that can be done to it — changing it, testing it, switching it on or off, and
 * removing it.
 *
 * @param clients - The clients.
 * @param readings - What the queue last heard from each.
 * @param testingId - The client being tested, whose state waits until it is done.
 * @param onChange - Called to change a client.
 * @param onTest - Called to test one.
 * @param onSwitch - Called to switch one on or off.
 * @param onRemove - Called to remove one.
 */
const DownloadClientsTable = ({
  clients,
  readings,
  testingId,
  onChange,
  onTest,
  onSwitch,
  onRemove,
}: DownloadClientsTableProps) => {
  const byId = useMemo(() => new Map(readings.map((reading) => [reading.id, reading])), [readings]);

  const columns = useMemo<DataTableColumn<DownloadClient>[]>(
    () => [
      {
        id: "name",
        header: t("common.client"),
        accessorFn: (client) => client.name,
        cell: ({ row }) => {
          const look = DOWNLOAD_CLIENT_LOOKS[row.original.kind];

          return (
            <span className="flex min-w-0 items-center gap-3">
              <IconTile of={look.icon} colour={look.colour} />
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="truncate font-medium text-text">
                  {row.original.name}
                  <span className="sr-only"> {look.label}</span>
                </span>
                <span className="truncate text-xs text-muted">
                  {row.original.kind === "plugin" || row.original.kind === "direct"
                    ? row.original.localPath
                    : row.original.url}
                </span>
              </span>
            </span>
          );
        },
      },
      {
        id: "priority",
        meta: { hidesOnPhones: true },
        header: t("common.priority"),
        accessorFn: (client) => client.priority,
        cell: ({ row }) => <span className="tabular-nums text-muted">{row.original.priority}</span>,
      },
      {
        id: "state",
        header: t("common.status"),
        accessorFn: (client) => describeClientState(client.isEnabled, byId.get(client.id)).label,
        cell: ({ row }) => {
          const state = describeClientState(row.original.isEnabled, byId.get(row.original.id));

          return testingId === row.original.id ? (
            <Spinner size="sm" label={t("common.testingName", { name: row.original.name })} />
          ) : (
            <StateWithReason state={state} />
          );
        },
      },
      {
        id: "speed",
        meta: { hidesOnPhones: true },
        header: t("common.speed"),
        accessorFn: (client) => byId.get(client.id)?.downloadBytesPerSecond ?? -1,
        cell: ({ row }) => {
          const reading = byId.get(row.original.id);

          return (
            <ReadoutLines
              lines={
                reading?.isReachable === true
                  ? speedsOf(reading.downloadBytesPerSecond, reading.uploadBytesPerSecond)
                  : []
              }
            />
          );
        },
      },
      {
        id: "test",
        header: "",
        enableSorting: false,
        meta: { end: true, hidesOnPhones: true },
        cell: ({ row }) => (
          <Button
            variant="ghost"
            size="sm"
            icon={PlugFilledIcon}
            aria-label={t("screens.downloadsPanel.downloadClientsTable.testName", {
              name: row.original.name,
            })}
            disabled={testingId !== null}
            onClick={() => {
              onTest(row.original);
            }}
          >
            {t("common.test")}
          </Button>
        ),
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
                  onChange(item);
                },
              },
              {
                id: "test",
                label: t("common.test"),
                detail: t("screens.downloadsPanel.downloadClientsTable.logsInAndAsksWhichVersion"),
                icon: PlugFilledIcon,
                isDisabled: testingId !== null,
                onChoose: () => {
                  onTest(item);
                },
              },
              {
                id: "switch",
                label: item.isEnabled ? t("common.switchOff") : t("common.switchOn"),
                icon: item.isEnabled ? ToggleOffIcon : ToggleOnIcon,
                onChoose: () => {
                  onSwitch(item);
                },
              },
            ],
          },
          {
            items: [
              {
                id: "remove",
                label: t("common.forget"),
                icon: BinFilledIcon,
                isDestructive: true,
                onChoose: () => {
                  onRemove(item);
                },
              },
            ],
          },
        ],
      ),
    ],
    [byId, testingId, onChange, onTest, onSwitch, onRemove],
  );

  return (
    <DataTable
      height="fill"
      label={t("screens.downloadsPanel.downloadClientsTable.downloadClients")}
      columns={columns}
      rows={[...clients]}
      getRowId={(client) => client.id}
      empty={t("screens.downloadsPanel.downloadClientsTable.noDownloadClientsYetAddQBittorrent")}
    />
  );
};

DownloadClientsTable.displayName = "DownloadClientsTable";

export { DownloadClientsTable };
