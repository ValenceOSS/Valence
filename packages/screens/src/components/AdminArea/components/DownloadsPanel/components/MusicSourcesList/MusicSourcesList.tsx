import { GripVertical as GripVerticalIcon } from '@keyline-icons/react';
import { useQuery } from '@tanstack/react-query';
import { CouldNotRead } from '@ValenceUI/CouldNotRead';
import { DataTable } from '@ValenceUI/DataTable';
import type { DataTableColumn } from '@ValenceUI/DataTable.types';
import { Icon } from '@ValenceUI/Icon';
import { SettingList } from '@ValenceUI/SettingList';
import { SettingRow } from '@ValenceUI/SettingRow';
import { Spinner } from '@ValenceUI/Spinner';
import { Switch } from '@ValenceUI/Switch';
import { requestsQueries } from '@ValenceClient/query/requestsQueries';
import { changeMusicSources } from '@ValenceClient/requests/fetchMusicSources';
import type { MusicSourceOrder } from '@ValenceContracts/schemas/MusicSources';
import { useSavesInTurn } from '@ValenceScreens/admin/useSavesInTurn';
import { MUSIC_SOURCE_NAMES } from './MUSIC_SOURCE_NAMES';
import { inSourceOrder } from './inSourceOrder';
import type { MusicSourceRow } from './MusicSourcesList.types';
import { say } from '@ValenceI18n/say';

/**
 * The columns of a table of the kinds of source, its handle to drag a row by and each kind's name.
 *
 * @param heading - What the table is the order for.
 * @returns The columns.
 */
const columnsOf = (heading: string): DataTableColumn<MusicSourceRow>[] => [
  {
    id: 'drag',
    header: '',
    enableSorting: false,
    meta: { shrinks: true },
    cell: () => (
      <Icon
        of={GripVerticalIcon}
        size={16}
        tone="muted"
        label={say('common.dragToChangeTheOrder')}
      />
    ),
  },
  {
    id: 'name',
    header: heading,
    enableSorting: false,
    meta: { fills: true },
    cell: ({ row }) => (
      <span className="font-medium text-text">{MUSIC_SOURCE_NAMES[row.original.id]()}</span>
    ),
  },
];

/**
 * The order the kinds of source — Soulseek, torrent and usenet — are searched in for music: one
 * after another for a song asked for on its own, until one has it, and for an album either all at
 * once, the best release winning, or in an order of its own. Only the kinds of source the server
 * has are listed, and nothing shows until there are two to put in order. Each order is changed by
 * dragging its rows, and saved as it is changed.
 */
const MusicSourcesList = () => {
  const sources = useQuery(requestsQueries.musicSources());
  const save = useSavesInTurn(requestsQueries.musicSources().queryKey, changeMusicSources);

  if (sources.isError) {
    return (
      <CouldNotRead
        said={say('screens.downloadsPanel.musicSourcesList.theMusicSourcesCouldNotBeRead')}
        isTryingAgain={sources.isFetching}
        onTryAgain={() => {
          void sources.refetch();
        }}
      />
    );
  }

  if (sources.isPending) {
    return (
      <Spinner
        isCentered
        label={say('screens.downloadsPanel.musicSourcesList.readingTheMusicSources')}
        size="sm"
      />
    );
  }

  const kept = sources.data;
  const offered = kept.available;

  if (offered.length < 2) {
    return null;
  }

  const rowsOf = (order: MusicSourceOrder) =>
    order.filter((kind) => offered.includes(kind)).map((id) => ({ id }));

  return (
    <div className="px-5 pb-2 pt-2">
      <div className="flex flex-col gap-2 border-t border-[var(--surface-line)]">
        <SettingRow
          title={say('screens.downloadsPanel.musicSourcesList.musicSources')}
          description={say('screens.downloadsPanel.musicSourcesList.aSongIsSearchedForInTurn')}
          className="pb-2"
        />

        <DataTable
          height="whole"
          label={say('screens.downloadsPanel.musicSourcesList.songOrder')}
          columns={columnsOf(say('common.songs2'))}
          rows={rowsOf(kept.songs)}
          getRowId={(row) => row.id}
          onReorder={(ids) => {
            const songs = inSourceOrder(ids, kept.songs, offered);

            if (songs !== null) {
              save({ ...kept, songs }, say('screens.downloadsPanel.musicSourcesList.songOrder'));
            }
          }}
          className="m-0"
        />

        <SettingList>
          <SettingRow
            title={say('screens.downloadsPanel.musicSourcesList.searchAlbumsInOrder')}
            description={say(
              'screens.downloadsPanel.musicSourcesList.offEverySourceIsSearchedAtOnce',
            )}
          >
            <Switch
              label={say('screens.downloadsPanel.musicSourcesList.searchAlbumsInOrder')}
              isLabelHidden
              isOn={kept.albums !== null}
              onToggle={() => {
                save(
                  { ...kept, albums: kept.albums === null ? [...kept.songs] : null },
                  say('screens.downloadsPanel.musicSourcesList.albumOrder'),
                );
              }}
            />
          </SettingRow>
        </SettingList>

        {kept.albums === null ? null : (
          <DataTable
            height="whole"
            label={say('screens.downloadsPanel.musicSourcesList.albumOrder')}
            columns={columnsOf(say('common.albums'))}
            rows={rowsOf(kept.albums)}
            getRowId={(row) => row.id}
            onReorder={(ids) => {
              const albums = inSourceOrder(ids, kept.albums ?? kept.songs, offered);

              if (albums !== null) {
                save(
                  { ...kept, albums },
                  say('screens.downloadsPanel.musicSourcesList.albumOrder'),
                );
              }
            }}
            className="m-0"
          />
        )}
      </div>
    </div>
  );
};

MusicSourcesList.displayName = 'MusicSourcesList';

export { MusicSourcesList };
