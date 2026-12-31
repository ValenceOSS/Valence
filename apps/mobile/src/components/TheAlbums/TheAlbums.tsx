import { Record } from "@keyline-icons/react-native";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { albumArtworkUrl } from "@ValenceClient/music/fetchMusic";
import { musicQueries } from "@ValenceClient/query/musicQueries";
import { AMusicTile } from "@ValenceMobile/components/AMusicTile/AMusicTile";
import { ANothingHere } from "@ValenceMobile/components/ANothingHere/ANothingHere";
import { APosterGrid } from "@ValenceMobile/components/APosterGrid/APosterGrid";
import { SegmentedRow } from "@ValenceMobile/components/SegmentedRow/SegmentedRow";
import { Words } from "@ValenceMobile/components/Words/Words";
import { onThisServer } from "@ValenceMobile/platform/onThisServer";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import { useAskAboutAnAlbum } from "@ValenceMobile/music/useAskAboutAnAlbum";
import type { AlbumOrder } from "@ValenceClient/music/fetchMusic";
import type { TheAlbumsProps } from "@ValenceMobile/components/TheAlbums/TheAlbums.types";
import { t } from "@ValenceI18n/t";
import { ASpinner } from "@ValenceMobile/components/ASpinner/ASpinner";

const ORDERS: readonly { id: AlbumOrder; label: string }[] = [
  { id: "recent", label: t("common.recentlyAdded") },
  { id: "title", label: t("common.aZ") },
  { id: "year", label: t("common.year") },
];

const ACROSS = 2;

/**
 * Every album in the music libraries, or only their compilations, as the web's albums page lays them
 * out: a grid of covers, put in order by when they arrived, by name or by year.
 *
 * @param onlyCompilations - Whether only compilations are shown, the albums of many artists.
 * @param onAlbum - Told which album to open.
 * @param onBack - Told somebody is done with it.
 */
const TheAlbums = ({ onlyCompilations = false, onAlbum, onBack }: TheAlbumsProps) => {
  const askAboutAnAlbum = useAskAboutAnAlbum();
  const colours = useTheColours();
  const [order, setOrder] = useState<AlbumOrder>("recent");
  const albums = useQuery(musicQueries.albums(order, onlyCompilations));

  return (
    <APosterGrid
      onBack={onBack}
      across={ACROSS}
      header={
        <>
          <Words size="title">
            {onlyCompilations
              ? t("client.requests.releaseTypeNames.compilations")
              : t("common.albums")}
          </Words>
          <SegmentedRow
            label={t("common.putTheAlbumsInOrderBy")}
            items={ORDERS}
            value={order}
            onSelect={(id) => {
              setOrder(ORDERS.find((one) => one.id === id)?.id ?? "recent");
            }}
          />
          {albums.isPending ? <ASpinner colour={colours.textMuted} /> : null}
          {albums.isError ? (
            <Words tone="danger">{t("common.yourAlbumsCouldNotBeRead")}</Words>
          ) : null}
          {albums.isSuccess && albums.data.length === 0 ? (
            <ANothingHere
              of={Record}
              title={
                onlyCompilations
                  ? t("screens.musicPage.albumsView.noCompilationsYet")
                  : t("common.noAlbumsYet")
              }
              detail={
                onlyCompilations
                  ? t("screens.musicPage.albumsView.compilationsAreAlbumsOfManyArtists")
                  : t("common.onceAMusicLibraryHasBeen")
              }
            />
          ) : null}
        </>
      }
      items={albums.data ?? []}
      keyOf={(album) => album.id}
      drawn={(album, width) => (
        <AMusicTile
          title={album.title}
          detail={album.artist.name}
          artwork={album.hasArtwork ? onThisServer(albumArtworkUrl(album.id)) : null}
          side={width}
          onPress={() => {
            onAlbum(album.id);
          }}
          onLongPress={() => {
            askAboutAnAlbum(album);
          }}
        />
      )}
    />
  );
};

TheAlbums.displayName = "TheAlbums";

export { TheAlbums };
