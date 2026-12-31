import { useState } from "react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Search as SearchIcon, Tag as TagIcon } from "@keyline-icons/react";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { ErrorState } from "@ValenceLabs/core/components/ErrorState/ErrorState";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { podcastQueries } from "@ValenceClient/query/podcastQueries";
import { PodcastGenreSchema } from "@ValenceContracts/schemas/PodcastGenre";
import { PodcastEpisodeShelf } from "@ValenceScreens/components/PodcastEpisodeShelf/PodcastEpisodeShelf";
import { PodcastShowShelf } from "@ValenceScreens/components/PodcastShowShelf/PodcastShowShelf";
import { useMusicNavigation } from "@ValenceScreens/music/useMusicNavigation";
import { PODCAST_GENRES } from "@ValenceScreens/podcasts/PODCAST_GENRES";
import { useLoadsMoreNearTheEnd } from "@ValenceScreens/scrolling/useLoadsMoreNearTheEnd";
import { SeeAllButton } from "@ValenceScreens/components/SeeAllButton/SeeAllButton";
import { PodcastGenreShelf } from "@ValenceScreens/components/MusicPage/components/PodcastsView/components/PodcastGenreShelf/PodcastGenreShelf";
import { t } from "@ValenceI18n/t";
import { ButtonGroup } from "@ValenceLabs/core/components/ButtonGroup/ButtonGroup";
import { MusicMenuButton } from "@ValenceScreens/components/MusicMenuButton/MusicMenuButton";
import { MusicTopBar } from "@ValenceScreens/components/MusicTopBar/MusicTopBar";
import type { PodcastsViewProps } from "@ValenceScreens/components/MusicPage/components/PodcastsView/PodcastsView.types";

const EVERY = "every";

const SHELVES_AT_ONCE = 4;

/**
 * Podcasts: the episodes somebody is partway through, the newest from the shows they follow, those
 * shows, the shows listened to most in this server's country from Apple's charts, and then a row
 * for each category, more of them as the page is scrolled. Each row opens the whole of its chart,
 * as does a category chosen from the menu: a grid that loads more as it is scrolled. A search shows
 * every show that matches.
 *
 * @param chart - The chart shown whole — of every category, or of one — or null for the rows.
 */
const PodcastsView = ({ chart = null }: PodcastsViewProps) => {
  const genre = chart === "top" ? null : chart;
  const isRows = chart === null;
  const [query, setQuery] = useState("");
  const [shelves, setShelves] = useState(SHELVES_AT_ONCE);
  const { open } = useMusicNavigation();
  const isSearching = query.trim() !== "";
  const mine = useQuery(podcastQueries.mine());
  const top = useInfiniteQuery({ ...podcastQueries.top(genre), enabled: !isSearching });
  const endOfTop = useLoadsMoreNearTheEnd(
    !isRows && top.hasNextPage && !top.isFetchNextPageError,
    top.isFetchingNextPage,
    () => {
      void top.fetchNextPage();
    },
  );
  const lastShelf = useInfiniteQuery({
    ...podcastQueries.top(PODCAST_GENRES[shelves - 1]?.id ?? null),
    enabled: isRows && !isSearching,
  });
  const endOfShelves = useLoadsMoreNearTheEnd(
    isRows && shelves < PODCAST_GENRES.length,
    lastShelf.isPending,
    () => {
      setShelves((shown) => shown + SHELVES_AT_ONCE);
    },
  );
  const found = useQuery(podcastQueries.search(query.trim()));
  const topShows = isRows
    ? (top.data?.pages[0]?.shows ?? [])
    : (top.data?.pages ?? []).flatMap((page) => page.shows);
  const genres = [...PODCAST_GENRES].sort((one, other) => one.label.localeCompare(other.label));
  const chosen = PODCAST_GENRES.find((one) => one.id === genre);

  return (
    <div className="flex flex-col gap-8 pb-12">
      <MusicTopBar>
        <Field
          label={t("screens.podcasts.searchPodcasts")}
          hideLabel
          className="w-full sm:w-64 sm:flex-none"
        >
          <Input
            type="search"
            size="sm"
            icon={SearchIcon}
            placeholder={t("screens.podcasts.searchPodcasts")}
            value={query}
            onValueChange={setQuery}
          />
        </Field>

        <ButtonGroup label={t("screens.podcasts.chooseACategory")} variant="secondary">
          <MusicMenuButton
            label={t("screens.podcasts.chooseACategory")}
            icon={TagIcon}
            shows={
              genres.find((one) => one.id === genre)?.label ?? t("screens.podcasts.everyCategory")
            }
            choices={[
              {
                label: t("screens.adminArea.indexerCatalogueDialog.category"),
                value: genre ?? EVERY,
                options: [
                  { id: EVERY, label: t("screens.podcasts.everyCategory") },
                  ...genres.map((one) => ({ id: one.id, label: one.label })),
                ],
                onChange: (id) => {
                  const picked = PodcastGenreSchema.safeParse(id);

                  setQuery("");
                  open(
                    picked.success
                      ? { kind: "podcasts", chart: picked.data }
                      : { kind: "podcasts" },
                  );
                },
              },
            ]}
          />
        </ButtonGroup>
      </MusicTopBar>

      {isSearching ? (
        found.data === undefined && found.isFetching ? (
          <Spinner center="page" label={t("screens.podcasts.searchingPodcasts")} />
        ) : (
          <PodcastShowShelf
            heading={t("screens.podcasts.showsFound")}
            layout="grid"
            shows={found.data ?? []}
          />
        )
      ) : top.isPending && (!isRows || mine.isPending) ? (
        <Spinner center="page" label={t("screens.podcasts.readingThePodcasts")} />
      ) : (
        <>
          {isRows ? (
            <>
              <PodcastEpisodeShelf
                heading={t("common.continueListening")}
                episodes={mine.data?.continuing ?? []}
              />
              <PodcastEpisodeShelf
                heading={t("common.newEpisodes")}
                episodes={mine.data?.newest ?? []}
              />
              <PodcastShowShelf
                heading={t("screens.podcasts.yourShows")}
                shows={mine.data?.shows ?? []}
              />
            </>
          ) : null}
          {top.isError || (top.data !== undefined && topShows.length === 0) ? (
            <ErrorState
              title={t("common.theTopPodcastsCouldNotBeRead")}
              tryingAgain={top.isFetching}
              onTryAgain={() => {
                void top.refetch();
              }}
            />
          ) : top.isPending ? (
            <Spinner center="page" label={t("screens.podcasts.readingThePodcasts")} />
          ) : (
            <PodcastShowShelf
              heading={chosen?.label ?? t("common.topPodcasts")}
              layout={isRows ? "rail" : "grid"}
              shows={topShows}
              {...(isRows
                ? {
                    action: (
                      <SeeAllButton
                        what={t("common.topPodcasts")}
                        view={{ kind: "podcasts", chart: "top" }}
                      />
                    ),
                  }
                : {})}
            />
          )}
          {isRows ? (
            <>
              {PODCAST_GENRES.slice(0, shelves).map((one) => (
                <PodcastGenreShelf key={one.id} genre={one.id} label={one.label} />
              ))}
              {shelves < PODCAST_GENRES.length ? <div ref={endOfShelves} aria-hidden /> : null}
            </>
          ) : top.isFetchNextPageError ? (
            <ErrorState
              title={t("common.theTopPodcastsCouldNotBeRead")}
              tryingAgain={top.isFetchingNextPage}
              onTryAgain={() => {
                void top.fetchNextPage();
              }}
            />
          ) : top.hasNextPage ? (
            <div ref={endOfTop} className="flex justify-center">
              <Spinner label={t("screens.podcasts.loadingMorePodcasts")} />
            </div>
          ) : null}
        </>
      )}
    </div>
  );
};

PodcastsView.displayName = "PodcastsView";

export { PodcastsView };
