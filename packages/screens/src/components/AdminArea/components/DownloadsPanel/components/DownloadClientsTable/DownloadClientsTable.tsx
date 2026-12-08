import { rowActionsColumn } from '@ValenceUI/DataTable/rowActionsColumn';
import { useMemo } from 'react';
import {
  Bin as BinFilledIcon,
  Pen as PenFilledIcon,
  Plug as PlugFilledIcon,
  ToggleOff as ToggleOffIcon,
  ToggleOn as ToggleOnIcon,
} from '@keyline-icons/react/fill';
import { Badge } from '@ValenceUI/Badge';
import { Button } from '@ValenceUI/Button';
import { DataTable } from '@ValenceUI/DataTable';
import { Icon } from '@ValenceUI/Icon';
import { Spinner } from '@ValenceUI/Spinner';
import { describeClientState } from '@ValenceScreens/components/AdminArea/components/DownloadsPanel/describeClientState';
import { ReadoutLines } from '@ValenceScreens/components/AdminArea/components/DownloadsPanel/components/ReadoutLines/ReadoutLines';
import { speedsOf } from '@ValenceScreens/components/AdminArea/components/DownloadsPanel/speedsOf';
import { HowToFix } from '@ValenceScreens/components/HowToFix/HowToFix';
import { IconTile } from '@ValenceScreens/components/IconTile/IconTile';
import { PanelCardInfo } from '@ValenceScreens/components/PanelCardInfo/PanelCardInfo';
import { DOWNLOAD_CLIENT_LOOKS } from '@ValenceScreens/components/AdminArea/DOWNLOAD_CLIENT_LOOKS';
import type { DataTableColumn } from '@ValenceUI/DataTable.types';
import type { DownloadClient } from '@ValenceContracts/schemas/DownloadClient';
import type { DownloadClientsTableProps } from './DownloadClientsTable.types';
import { say } from '@ValenceI18n/say';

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
        id: 'name',
        header: say('common.client'),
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
                <span className="truncate text-xs text-text-muted">
                  {row.original.kind === 'plugin' || row.original.kind === 'direct'
                    ? row.original.localPath
                    : row.original.url}
                </span>
              </span>
            </span>
          );
        },
      },
      {
        id: 'priority',
        meta: { hidesOnPhones: true },
        header: say('common.priority'),
        accessorFn: (client) => client.priority,
        cell: ({ row }) => (
          <span className="tabular-nums text-text-muted">{row.original.priority}</span>
        ),
      },
      {
        id: 'state',
        header: say('common.status'),
        accessorFn: (client) => describeClientState(client.isEnabled, byId.get(client.id)).label,
        cell: ({ row }) => {
          const state = describeClientState(row.original.isEnabled, byId.get(row.original.id));

          return testingId === row.original.id ? (
            <Spinner size="sm" label={say('common.testingName', { name: row.original.name })} />
          ) : (
            <span className="flex items-center gap-1.5">
              <Badge size="sm" tone={state.tone}>
                {state.label}
              </Badge>

              {state.detail === null ? null : (
                <PanelCardInfo
                  label={say('screens.downloadsPanel.downloadClientsTable.whyNameIsOffline', {
                    name: row.original.name,
                  })}
                  detail={
                    <span className="flex flex-col items-start gap-2">
                      {state.detail}
                      <HowToFix href={state.help} />
                    </span>
                  }
                  side="top"
                  align="start"
                />
              )}
            </span>
          );
        },
      },
      {
        id: 'speed',
        meta: { hidesOnPhones: true },
        header: say('common.speed'),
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
        id: 'test',
        header: '',
        enableSorting: false,
        meta: { shrinks: true, hidesOnPhones: true },
        cell: ({ row }) => (
          <Button
            variant="ghost"
            size="sm"
            label={say('screens.downloadsPanel.downloadClientsTable.testName', {
              name: row.original.name,
            })}
            disabled={testingId !== null}
            onClick={() => {
              onTest(row.original);
            }}
          >
            {say('common.test')}
            <Icon of={PlugFilledIcon} size={14} />
          </Button>
        ),
      },
      rowActionsColumn(
        (item) => item.name,
        (item) => [
          {
            items: [
              {
                id: 'change',
                label: say('common.change'),
                icon: <Icon of={PenFilledIcon} size={15} />,
                onChoose: () => {
                  onChange(item);
                },
              },
              {
                id: 'test',
                label: say('common.test'),
                detail: say(
                  'screens.downloadsPanel.downloadClientsTable.logsInAndAsksWhichVersion',
                ),
                icon: <Icon of={PlugFilledIcon} size={15} />,
                isDisabled: testingId !== null,
                onChoose: () => {
                  onTest(item);
                },
              },
              {
                id: 'switch',
                label: item.isEnabled ? say('common.switchOff') : say('common.switchOn'),
                icon: <Icon of={item.isEnabled ? ToggleOffIcon : ToggleOnIcon} size={15} />,
                onChoose: () => {
                  onSwitch(item);
                },
              },
            ],
          },
          {
            items: [
              {
                id: 'remove',
                label: say('common.forget'),
                icon: <Icon of={BinFilledIcon} size={15} />,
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
      height="fills"
      label={say('screens.downloadsPanel.downloadClientsTable.downloadClients')}
      columns={columns}
      rows={[...clients]}
      getRowId={(client) => client.id}
      emptyMessage={say(
        'screens.downloadsPanel.downloadClientsTable.noDownloadClientsYetAddQBittorrent',
      )}
    />
  );
};

DownloadClientsTable.displayName = 'DownloadClientsTable';

export { DownloadClientsTable };
