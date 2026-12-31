import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { RADIO_GENRES } from "@ValenceScreens/music/RADIO_GENRES";
import { ErrorState } from "@ValenceLabs/core/components/ErrorState/ErrorState";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Globe as GlobeIcon,
  Plus as PlusIcon,
  Search as SearchIcon,
  Tag as TagIcon,
} from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { musicQueries } from "@ValenceClient/query/musicQueries";
import { radioQueries } from "@ValenceClient/query/radioQueries";
import { useMusicPreferences } from "@ValenceClient/music/useMusicPreferences";
import { StationShelf } from "@ValenceScreens/components/StationShelf/StationShelf";
import { regionName } from "@ValenceScreens/live/regionName";
import { AddStationDialog } from "@ValenceScreens/components/MusicPage/components/RadioView/components/AddStationDialog/AddStationDialog";
import { t } from "@ValenceI18n/t";
import { ButtonGroup } from "@ValenceLabs/core/components/ButtonGroup/ButtonGroup";
import { MusicMenuButton } from "@ValenceScreens/components/MusicMenuButton/MusicMenuButton";
import { MusicTopBar } from "@ValenceScreens/components/MusicTopBar/MusicTopBar";

const EVERY = "";

const ALL = "*";

const GENRES_FOR_THEM = 3;

/**
 * Live radio: the stations this profile keeps — favourites and those played lately — stations of
 * the genres it listens to, and the most listened to and rising stations everywhere, from the open
 * directory Radio Browser. A search, or a genre or another country chosen, shows every station that
 * matches instead. The genres offered are a fixed set of real ones, in alphabetical order, rather
 * than the directory's own most-used tags, which mix in places and words in other languages.
 * Stations of its own can be added by address or from an M3U or PLS file.
 *
 * It starts in the profile's own country, or else the server's, so the stations nearest to home
 * lead rather than tens of thousands from everywhere; every country is a choice away.
 */
const RadioView = () => {
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState(EVERY);
  const [picked, setPicked] = useState<string | null>(null);
  const { preferences } = useMusicPreferences();
  const [isAdding, setIsAdding] = useState(false);
  const mine = useQuery(radioQueries.mine());
  const browse = useQuery(radioQueries.browse());
  const played = useQuery(musicQueries.albums("played"));
  const preferencesAsked = useQuery(musicQueries.preferences());
  const isHomeKnown = !browse.isPending && !preferencesAsked.isPending;
  const countries = browse.data?.countries ?? [];
  const home =
    countries.find((one) => one.code.toUpperCase() === preferences?.homeCountry)?.code ?? EVERY;
  const country = picked ?? home;
  const isSearching =
    query.trim() !== "" || tag !== EVERY || (country !== EVERY && country !== home);
  const inCountry = country === EVERY ? {} : { country };
  const found = useQuery({
    ...radioQueries.search({
      ...(query.trim() === "" ? {} : { query: query.trim() }),
      ...(tag === EVERY ? {} : { tag }),
      ...(country === EVERY ? {} : { country }),
    }),
    enabled: isSearching,
  });
  const popular = useQuery({
    ...radioQueries.search({ order: "clickcount", ...inCountry }),
    enabled: isHomeKnown && !isSearching,
  });
  const rising = useQuery({
    ...radioQueries.search({ order: "trend", ...inCountry }),
    enabled: isHomeKnown && !isSearching,
  });
  const theirGenres = useMemo(() => {
    const counted = new Map<string, { name: string; times: number }>();

    for (const album of played.data ?? []) {
      for (const genre of album.genres) {
        const tag = genre.toLowerCase();

        counted.set(tag, {
          name: counted.get(tag)?.name ?? genre,
          times: (counted.get(tag)?.times ?? 0) + 1,
        });
      }
    }

    return [...counted]
      .sort((one, other) => other[1].times - one[1].times)
      .slice(0, GENRES_FOR_THEM)
      .map(([tag, { name }]) => ({ tag, name }));
  }, [played.data]);
  const forThem = useQuery({
    ...radioQueries.search({ tag: theirGenres[0]?.tag ?? "", ...inCountry }),
    enabled: isHomeKnown && !isSearching && theirGenres.length > 0,
  });
  const genres = [...RADIO_GENRES].sort((one, other) => one.label.localeCompare(other.label));
  const countryName =
    country === EVERY || !countries.some((one) => one.code === country)
      ? undefined
      : regionName(country.toUpperCase());

  return (
    <div className="flex flex-col gap-8 pb-12">
      <MusicTopBar
        end={
          <Button
            variant="secondary"
            size="sm"
            icon={PlusIcon}
            onClick={() => {
              setIsAdding(true);
            }}
          >
            {t("screens.radio.addStation")}
          </Button>
        }
      >
        <Field
          label={t("screens.radio.searchStations")}
          hideLabel
          className="w-full sm:w-64 sm:flex-none"
        >
          <Input
            type="search"
            size="sm"
            icon={SearchIcon}
            placeholder={t("screens.radio.searchStations")}
            value={query}
            onValueChange={setQuery}
          />
        </Field>

        <ButtonGroup label={t("screens.radio.whichStationsAreShown")} variant="secondary">
          <MusicMenuButton
            label={t("common.chooseAGenre")}
            icon={TagIcon}
            shows={
              tag === EVERY
                ? t("screens.bookLibrary.everyGenre")
                : (genres.find((one) => one.tag === tag)?.label ?? tag)
            }
            choices={[
              {
                label: t("common.genre"),
                value: tag === EVERY ? ALL : tag,
                options: [
                  { id: ALL, label: t("screens.bookLibrary.everyGenre") },
                  ...genres.map((one) => ({ id: one.tag, label: one.label })),
                ],
                onChange: (chosen) => {
                  setTag(chosen === ALL ? EVERY : chosen);
                },
              },
            ]}
          />
          <MusicMenuButton
            label={t("screens.radio.chooseACountry")}
            icon={GlobeIcon}
            shows={countryName ?? t("screens.radio.everyCountry")}
            choices={[
              {
                label: t("screens.adminArea.settingsPanel.country"),
                value: countryName === undefined ? ALL : country,
                options: [
                  { id: ALL, label: t("screens.radio.everyCountry") },
                  ...countries
                    .map((one) => ({ id: one.code, label: regionName(one.code.toUpperCase()) }))
                    .sort((one, other) => one.label.localeCompare(other.label)),
                ],
                onChange: (chosen) => {
                  setPicked(chosen === ALL ? EVERY : chosen);
                },
              },
            ]}
          />
        </ButtonGroup>
      </MusicTopBar>

      {isSearching ? (
        found.data === undefined && found.isFetching ? (
          <Spinner center="page" label={t("screens.radio.searchingStations")} />
        ) : (
          <StationShelf
            heading={t("screens.radio.stationsFound")}
            layout="grid"
            stations={found.data ?? []}
          />
        )
      ) : popular.isPending && mine.isPending ? (
        <Spinner center="page" label={t("screens.radio.readingTheStations")} />
      ) : popular.isError && rising.isError ? (
        <ErrorState
          title={t("common.theStationsCouldNotBeRead")}
          tryingAgain={popular.isFetching}
          onTryAgain={() => {
            void popular.refetch();
            void rising.refetch();
          }}
        />
      ) : (
        <>
          <StationShelf
            heading={t("screens.radio.yourFavourites")}
            stations={mine.data?.favourites ?? []}
          />
          <StationShelf
            heading={t("screens.musicPage.musicHome.recentlyPlayed")}
            stations={mine.data?.recent ?? []}
          />
          {theirGenres[0] === undefined ? null : (
            <StationShelf
              heading={t("screens.radio.stationsForGenre", { genre: theirGenres[0].name })}
              stations={forThem.data ?? []}
            />
          )}
          <StationShelf heading={t("common.mostListenedTo")} stations={popular.data ?? []} />
          <StationShelf heading={t("common.rising")} stations={rising.data ?? []} />
          <StationShelf heading={t("screens.radio.yourOwn")} stations={mine.data?.own ?? []} />
        </>
      )}

      <AddStationDialog
        isOpen={isAdding}
        onClose={() => {
          setIsAdding(false);
        }}
      />
    </div>
  );
};

RadioView.displayName = "RadioView";

export { RadioView };
