import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Earth as CountryIcon, Tag as GenreIcon } from "@keyline-icons/react";
import { ErrorState } from "@ValenceLabs/core/components/ErrorState/ErrorState";
import { Select } from "@ValenceLabs/core/components/Select/Select";
import { SelectItem } from "@ValenceLabs/core/components/SelectItem/SelectItem";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { requestsQueries } from "@ValenceClient/query/requestsQueries";
import { radioQueries } from "@ValenceClient/query/radioQueries";
import { useMusicPreferences } from "@ValenceClient/music/useMusicPreferences";
import { AskableMusicTile } from "@ValenceScreens/components/RequestsPage/components/AskableMusicTile/AskableMusicTile";
import { GridSizeChooser } from "@ValenceScreens/components/GridSizeChooser/GridSizeChooser";
import { MusicShelf } from "@ValenceScreens/components/MusicShelf/MusicShelf";
import { readGridSize, saveGridSize } from "@ValenceScreens/library/gridSizePreference";
import { MUSIC_CHART_GENRES } from "@ValenceScreens/music/MUSIC_CHART_GENRES";
import { usePlace } from "@ValenceScreens/navigation/usePlace";
import type { MusicChartViewProps } from "@ValenceScreens/components/MusicPage/components/MusicChartView/MusicChartView.types";
import { t } from "@ValenceI18n/t";

/**
 * The whole of one chart of what people are listening to, albums or artists, as a grid to scroll
 * down: up to the hundred the chart holds, narrowed to one genre and drawn at the size chosen, each
 * saying where it stands with this server and opening the page for asking for it. It is the chart of
 * the profile's own country, or else the server's, and of any other country chosen.
 *
 * @param chart - Whether the albums or the artists.
 */
const MusicChartView = ({ chart }: MusicChartViewProps) => {
  const { go } = usePlace();
  const [genre, setGenre] = useState(0);
  const [size, setSize] = useState(readGridSize);
  const [picked, setPicked] = useState<string | null>(null);
  const { preferences } = useMusicPreferences();
  const browse = useQuery(radioQueries.browse());
  const country = picked ?? preferences?.homeCountry ?? null;
  const countries = browse.data?.countries ?? [];
  const asked = useQuery(requestsQueries.musicChart(chart, genre, country));
  const heading =
    chart === "album"
      ? t("server.catalogue.discoverShelves.popularAlbums")
      : t("screens.musicPage.musicChartView.trendingArtists");

  const tools = (
    <div className="flex items-center gap-3">
      <Select
        aria-label={t("common.chooseAGenre")}
        icon={GenreIcon}
        value={genre.toString()}
        onValueChange={(id) => {
          setGenre(Number(id));
        }}
      >
        {MUSIC_CHART_GENRES.map((one) => (
          <SelectItem key={one.id} value={one.id.toString()}>
            {one.label}
          </SelectItem>
        ))}
      </Select>

      {countries.length === 0 ? null : (
        <Select
          aria-label={t("screens.radio.chooseACountry")}
          icon={CountryIcon}
          value={country ?? ""}
          onValueChange={setPicked}
        >
          {countries.map((one) => (
            <SelectItem key={one.code} value={one.code.toUpperCase()}>
              {one.name}
            </SelectItem>
          ))}
        </Select>
      )}

      <GridSizeChooser
        className="shrink-0"
        value={size}
        onValueChange={(next) => {
          setSize(next);
          saveGridSize(next);
        }}
      />
    </div>
  );

  if (asked.isError) {
    return (
      <div className="pt-6 pb-12">
        <ErrorState
          title={t("screens.musicPage.musicChartView.thatChartCouldNotBeRead")}
          tryingAgain={asked.isFetching}
          onTryAgain={() => {
            void asked.refetch();
          }}
        />
      </div>
    );
  }

  if (asked.data === undefined) {
    return <Spinner center="page" label={t("screens.musicPage.musicChartView.readingTheChart")} />;
  }

  return (
    <div className="pt-6 pb-12">
      <MusicShelf
        heading={heading}
        layout="grid"
        gridSize={size}
        count={asked.data.titles.length}
        action={tools}
        tiles={asked.data.titles.map((title) => ({
          key: title.id,
          tile: (
            <AskableMusicTile
              title={title}
              onAsk={(asking) => {
                go({ asking });
              }}
            />
          ),
        }))}
      />
    </div>
  );
};

MusicChartView.displayName = "MusicChartView";

export { MusicChartView };
