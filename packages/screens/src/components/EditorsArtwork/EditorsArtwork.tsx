import { MixArtwork } from "@ValenceScreens/components/MixArtwork/MixArtwork";
import { ChartArtwork } from "@ValenceScreens/components/ChartArtwork/ChartArtwork";
import { catalogueArtistPictureUrl } from "@ValenceClient/music/catalogueArtistPictureUrl";
import { t } from "@ValenceI18n/t";
import type { EditorsArtworkProps } from "@ValenceScreens/components/EditorsArtwork/EditorsArtwork.types";

/**
 * The picture Valence draws for one of the editors' playlists, wherever it is shown — on its card,
 * and on the page and in the list of a profile that follows it: a country's chart as its flag in
 * tiles, and any other as a mix, its lead artist's picture across it.
 *
 * @param playlist - The editors' playlist.
 */
const EditorsArtwork = ({ playlist }: EditorsArtworkProps) =>
  playlist.chart === null ? (
    <MixArtwork
      badge={t("common.playlist")}
      mix={{
        id: playlist.id,
        kind: "mood",
        title: playlist.title,
        faces:
          playlist.leadArtist === null
            ? []
            : [
                {
                  id: playlist.leadArtist,
                  name: playlist.leadArtist,
                  albumId: null,
                  pictureUrl: catalogueArtistPictureUrl(playlist.leadArtist),
                },
              ],
        coverAlbumIds: [],
        coverUrls: [],
      }}
    />
  ) : (
    <ChartArtwork
      size={playlist.chart.size}
      place={playlist.chart.place}
      country={playlist.chart.country}
      isCity={playlist.chart.isCity}
    />
  );

EditorsArtwork.displayName = "EditorsArtwork";

export { EditorsArtwork };
