import { useQuery } from "@tanstack/react-query";
import { ErrorState } from "@ValenceLabs/core/components/ErrorState/ErrorState";
import { DataTable } from "@ValenceLabs/core/components/DataTable/DataTable";
import type { DataTableColumn } from "@ValenceLabs/core/components/DataTable/DataTable.types";
import { List } from "@ValenceLabs/core/components/List/List";
import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { Switch } from "@ValenceLabs/core/components/Switch/Switch";
import { requestsQueries } from "@ValenceClient/query/requestsQueries";
import { changeMusicSources } from "@ValenceClient/requests/fetchMusicSources";
import type { MusicSourceOrder } from "@ValenceContracts/schemas/MusicSources";
import { useSavesInTurn } from "@ValenceScreens/admin/useSavesInTurn";
import { MUSIC_SOURCE_NAMES } from "@ValenceScreens/components/AdminArea/components/DownloadsPanel/components/MusicSourcesList/MUSIC_SOURCE_NAMES";
import { inSourceOrder } from "@ValenceScreens/components/AdminArea/components/DownloadsPanel/components/MusicSourcesList/inSourceOrder";
import type { MusicSourceRow } from "@ValenceScreens/components/AdminArea/components/DownloadsPanel/components/MusicSourcesList/MusicSourcesList.types";
import { t } from "@ValenceI18n/t";

/**
 * The columns of a table of the kinds of source: each kind's name.
 *
 * @param heading - What the table is the order for.
 * @returns The columns.
 */
const columnsOf = (heading: string): DataTableColumn<MusicSourceRow>[] => [
  {
    id: "name",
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
 * dragging its rows or moving them with the arrow keys on their handles, and saved as it is
 * changed.
 */
const MusicSourcesList = () => {
  const sources = useQuery(requestsQueries.musicSources());
  const save = useSavesInTurn(requestsQueries.musicSources().queryKey, changeMusicSources);

  if (sources.isError) {
    return (
      <ErrorState
        tryAgainLabel={t("common.tryAgain")}
        size="compact"
        title={t("screens.downloadsPanel.musicSourcesList.theMusicSourcesCouldNotBeRead")}
        tryingAgain={sources.isFetching}
        onTryAgain={() => {
          void sources.refetch();
        }}
      />
    );
  }

  if (sources.isPending) {
    return (
      <Spinner
        center="area"
        label={t("screens.downloadsPanel.musicSourcesList.readingTheMusicSources")}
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
        <ListRow
          title={t("screens.downloadsPanel.musicSourcesList.musicSources")}
          description={t("screens.downloadsPanel.musicSourcesList.aSongIsSearchedForInTurn")}
          className="pb-2"
        />

        <DataTable
          height="auto"
          label={t("screens.downloadsPanel.musicSourcesList.songOrder")}
          columns={columnsOf(t("common.songs2"))}
          rows={rowsOf(kept.songs)}
          getRowId={(row) => row.id}
          getRowName={(row) => MUSIC_SOURCE_NAMES[row.id]()}
          onReorder={(ids) => {
            const songs = inSourceOrder(ids, kept.songs, offered);

            if (songs !== null) {
              save({ ...kept, songs }, t("screens.downloadsPanel.musicSourcesList.songOrder"));
            }
          }}
          className="m-0"
        />

        <List>
          <ListRow
            title={t("screens.downloadsPanel.musicSourcesList.searchAlbumsInOrder")}
            description={t(
              "screens.downloadsPanel.musicSourcesList.offEverySourceIsSearchedAtOnce",
            )}
          >
            <Switch
              label={t("screens.downloadsPanel.musicSourcesList.searchAlbumsInOrder")}
              hideLabel
              checked={kept.albums !== null}
              onCheckedChange={() => {
                save(
                  { ...kept, albums: kept.albums === null ? [...kept.songs] : null },
                  t("screens.downloadsPanel.musicSourcesList.albumOrder"),
                );
              }}
            />
          </ListRow>
        </List>

        {kept.albums === null ? null : (
          <DataTable
            height="auto"
            label={t("screens.downloadsPanel.musicSourcesList.albumOrder")}
            columns={columnsOf(t("common.albums"))}
            rows={rowsOf(kept.albums)}
            getRowId={(row) => row.id}
            getRowName={(row) => MUSIC_SOURCE_NAMES[row.id]()}
            onReorder={(ids) => {
              const albums = inSourceOrder(ids, kept.albums ?? kept.songs, offered);

              if (albums !== null) {
                save({ ...kept, albums }, t("screens.downloadsPanel.musicSourcesList.albumOrder"));
              }
            }}
            className="m-0"
          />
        )}
      </div>
    </div>
  );
};

MusicSourcesList.displayName = "MusicSourcesList";

export { MusicSourcesList };
