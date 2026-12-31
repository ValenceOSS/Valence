import { useMemo, useState } from "react";
import { SpacedTime } from "@ValenceLabs/core/components/SpacedTime/SpacedTime";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import {
  ArrowDownWideNarrow as SortIcon,
  MusicNote as MusicNoteIcon,
  Search as SearchIcon,
  Shuffle as ShuffleIcon,
} from "@keyline-icons/react";
import { Play as PlayFilledIcon } from "@keyline-icons/react/fill";
import { ErrorState } from "@ValenceLabs/core/components/ErrorState/ErrorState";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { FilterMenu } from "@ValenceLabs/core/components/FilterMenu/FilterMenu";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { EmptyState } from "@ValenceLabs/core/components/EmptyState/EmptyState";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { formatDuration } from "@ValenceCore/functions/formatDuration";
import { MUSIC_SONG_SORTS } from "@ValenceContracts/constants/MUSIC_SONG_SORTS";
import { musicQueries } from "@ValenceClient/query/musicQueries";
import { useMusicPlayer } from "@ValenceClient/music/useMusicPlayer";
import { useSettled } from "@ValenceClient/timing/useSettled";
import { TrackList } from "@ValenceScreens/components/TrackList/TrackList";
import { MUSIC_LANES } from "@ValenceScreens/music/musicLanes";
import { useLoadsMoreNearTheEnd } from "@ValenceScreens/scrolling/useLoadsMoreNearTheEnd";
import type { MusicSongSort } from "@ValenceContracts/schemas/MusicSongs";
import type { FilterGroup } from "@ValenceLabs/core/components/FilterMenu/FilterMenu.types";
import type { SongsWanted } from "@ValenceClient/music/SongsWanted";
import { ButtonGroup } from "@ValenceLabs/core/components/ButtonGroup/ButtonGroup";
import { t } from "@ValenceI18n/t";
import { MusicMenuButton } from "@ValenceScreens/components/MusicMenuButton/MusicMenuButton";
import { MusicTopBar } from "@ValenceScreens/components/MusicTopBar/MusicTopBar";

const SEARCH_SETTLES_MS = 250;

const SOURCE = { kind: "tracks", id: null, name: t("common.songs2") } as const;

/**
 * Every song in the music libraries this profile may hear, as one list: sorted by title, artist,
 * album, year, when it was added, length or how often it has been played, either way round, and
 * narrowed by what is typed, a genre, liked songs only, or lossless or lossy files. The songs are
 * read a page at a time as the list is scrolled, so a library of tens of thousands opens at once.
 */
const SongsView = () => {
  const [typed, setTyped] = useState("");
  const [sort, setSort] = useState<MusicSongSort>("title");
  const [order, setOrder] = useState<"asc" | "desc">("asc");
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set());
  const q = useSettled(typed, SEARCH_SETTLES_MS);
  const { player } = useMusicPlayer();
  const genres = useQuery(musicQueries.genres());
  const chosenGenre = [...chosen].find((id) => id.startsWith("genre:"));
  const wanted: SongsWanted = {
    sort,
    order,
    q,
    genre: chosenGenre === undefined ? null : chosenGenre.slice("genre:".length),
    isLiked: chosen.has("liked"),
    quality: chosen.has("quality:lossless")
      ? "lossless"
      : chosen.has("quality:lossy")
        ? "lossy"
        : null,
  };
  const asked = useInfiniteQuery(musicQueries.songs(wanted));
  const tracks = useMemo(
    () => (asked.data?.pages ?? []).flatMap((page) => page.tracks),
    [asked.data],
  );
  const first = asked.data?.pages[0];
  const endRef = useLoadsMoreNearTheEnd(asked.hasNextPage, asked.isFetchingNextPage, () => {
    void asked.fetchNextPage();
  });
  const sortNames: Record<MusicSongSort, string> = {
    title: t("common.title"),
    artist: t("common.artist"),
    album: t("common.album"),
    year: t("common.year"),
    added: t("common.recentlyAdded"),
    length: t("screens.adminArea.titlePage.trackTable.length"),
    plays: t("screens.importWizard.importReportView.plays"),
  };
  const filterGroups: FilterGroup[] = [
    {
      name: t("screens.musicPage.songsView.only"),
      options: [{ id: "liked", label: t("common.likedSongs2") }],
    },
    {
      name: t("common.quality"),
      isSingle: true,
      options: [
        { id: "quality:lossless", label: t("common.lossless") },
        { id: "quality:lossy", label: t("screens.musicPage.songsView.lossy") },
      ],
    },
    ...((genres.data ?? []).length === 0
      ? []
      : [
          {
            name: t("common.genre"),
            isSingle: true,
            options: (genres.data ?? []).map((genre) => ({ id: `genre:${genre}`, label: genre })),
          },
        ]),
  ];

  if (asked.isError) {
    return (
      <ErrorState
        title={t("common.theSongsCouldNotBeRead")}
        tryingAgain={asked.isFetching}
        onTryAgain={() => {
          void asked.refetch();
        }}
      />
    );
  }

  return (
    <article className="flex flex-col">
      <MusicTopBar
        count={
          first === undefined ? undefined : (
            <>
              {t("common.count.songs", { count: first.total })} ·{" "}
              <SpacedTime time={formatDuration(first.totalSeconds)} />
            </>
          )
        }
        end={
          <>
            <ButtonGroup label={t("screens.musicPage.songsView.playTheSongs")} variant="secondary">
              <Button
                variant="secondary"
                size="sm"
                icon={PlayFilledIcon}
                label={t("common.play")}
                disabled={tracks.length === 0}
                onClick={() => {
                  player.play(tracks, 0, { source: SOURCE });
                }}
              />
              <Button
                variant="secondary"
                size="sm"
                icon={ShuffleIcon}
                label={t("screens.musicPage.songsView.shuffleTheSongs")}
                disabled={tracks.length === 0}
                onClick={() => {
                  player.play(tracks, Math.floor(Math.random() * tracks.length), {
                    source: SOURCE,
                    isShuffled: true,
                  });
                }}
              />
            </ButtonGroup>
          </>
        }
      >
        <Field
          label={t("screens.musicPage.songsView.searchTheSongs")}
          hideLabel
          className="w-full sm:w-64 sm:flex-none"
        >
          <Input
            type="search"
            size="sm"
            icon={SearchIcon}
            value={typed}
            placeholder={t("screens.musicPage.songsView.titleArtistOrAlbum")}
            onValueChange={setTyped}
          />
        </Field>
        <ButtonGroup
          label={t("screens.musicPage.songsView.howTheSongsAreShown")}
          variant="secondary"
        >
          <FilterMenu
            label={t("screens.musicPage.songsView.filterTheSongs")}
            showsWords
            filtersLabel={t("common.filters")}
            clearLabel={t("ui.filterMenu.clearFilters")}
            countLabel={(count) => t("common.countFiltersOn", { count })}
            variant="secondary"
            groups={filterGroups}
            selected={chosen}
            onChange={setChosen}
          />

          <MusicMenuButton
            label={t("screens.musicPage.songsView.sortTheSongs")}
            icon={SortIcon}
            shows={sortNames[sort]}
            choices={[
              {
                label: t("common.order"),
                value: sort,
                options: MUSIC_SONG_SORTS.map((one) => ({ id: one, label: sortNames[one] })),
                onChange: (id) => {
                  const picked = MUSIC_SONG_SORTS.find((one) => one === id);

                  if (picked !== undefined) {
                    setSort(picked);
                    setOrder(
                      picked === "added" || picked === "plays" || picked === "year"
                        ? "desc"
                        : "asc",
                    );
                  }
                },
              },
              {
                label: t("screens.musicPage.songsView.direction"),
                value: order,
                options: [
                  {
                    id: "asc",
                    label: t("screens.definitionSettingsFields.describeOptionLabel.ascending"),
                  },
                  {
                    id: "desc",
                    label: t("screens.definitionSettingsFields.describeOptionLabel.descending"),
                  },
                ],
                onChange: (id) => {
                  setOrder(id === "desc" ? "desc" : "asc");
                },
              },
            ]}
          />
        </ButtonGroup>
      </MusicTopBar>

      <div className={`pt-2 pb-3 ${MUSIC_LANES.tracks}`}>
        {asked.isPending ? (
          <Spinner center="page" label={t("screens.musicPage.songsView.readingTheSongs")} />
        ) : tracks.length === 0 ? (
          <EmptyState
            icon={MusicNoteIcon}
            title={t("screens.musicPage.songsView.noSongsMatch")}
            detail={t("screens.musicPage.songsView.tryOtherWordsOrFilters")}
          />
        ) : (
          <>
            <TrackList
              hasHeading
              isAlwaysVirtual
              label={t("common.songs2")}
              tracks={tracks}
              showsArtwork
              showsAlbum
              numbering="position"
              onPlay={(index) => {
                player.play(tracks, index, { source: SOURCE });
              }}
            />
            <div ref={endRef} aria-hidden="true" />
          </>
        )}
      </div>
    </article>
  );
};

SongsView.displayName = "SongsView";

export { SongsView };
