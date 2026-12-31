import { useQuery } from "@tanstack/react-query";
import { artworkUrl } from "@ValenceClient/library/artworkUrl";
import { MediaTile } from "@ValenceLabs/core/components/MediaTile/MediaTile";
import { Rail } from "@ValenceLabs/core/components/Rail/Rail";
import { describeAirDate } from "@ValenceCore/functions/describeAirDate";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import type { ComingUpProps } from "@ValenceScreens/components/ComingUp/ComingUp.types";
import { t } from "@ValenceI18n/t";

/**
 * A row of the programmes in the library that have an episode still to come, soonest first, each
 * saying which episode it is and when it airs, so what is worth coming back for is on the front page
 * rather than something to remember.
 *
 * It says nothing at all where nothing is coming, or where the catalogue could not be asked, since
 * an empty row is noise on a page that is otherwise about what to watch.
 *
 * @param onOpenShow - Told which programme was chosen.
 */
const ComingUp = ({ onOpenShow }: ComingUpProps) => {
  const asked = useQuery(libraryQueries.comingUp());
  const coming = asked.data ?? [];

  if (coming.length === 0) {
    return null;
  }

  const today = new Date().toISOString().slice(0, 10);

  return (
    <Rail title={t("common.comingUp")} cards="poster">
      {coming.map(({ show, episode }) => (
        <MediaTile
          key={show.id}
          shape="poster"
          title={show.title}
          label={show.title}
          subtitle={t("common.sSeasonNumberEEpisodeNumberAirDate", {
            seasonNumber: episode.seasonNumber.toString(),
            episodeNumber: episode.episodeNumber.toString(),
            airDate: describeAirDate(episode.airDate, today),
          })}
          picture={artworkUrl(show.coverMediaId, "poster", { size: "small" })}
          onPress={() => {
            onOpenShow(show.seriesId ?? show.id);
          }}
        />
      ))}
    </Rail>
  );
};

ComingUp.displayName = "ComingUp";

export { ComingUp };
