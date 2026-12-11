import { useState } from 'react';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { Search as SearchIcon, Tag as TagIcon } from '@keyline-icons/react';
import { Icon } from '@ValenceUI/Icon';
import { Spinner } from '@ValenceUI/Spinner';
import { CouldNotRead } from '@ValenceUI/CouldNotRead';
import { OptionMenu } from '@ValenceUI/OptionMenu';
import { TextField } from '@ValenceUI/TextField';
import { JOINED_LOOKS } from '@ValenceUI/tokens/joinedLooks';
import { podcastQueries } from '@ValenceClient/query/podcastQueries';
import { PodcastGenreSchema } from '@ValenceContracts/schemas/PodcastGenre';
import { PodcastEpisodeShelf } from '@ValenceScreens/components/PodcastEpisodeShelf/PodcastEpisodeShelf';
import { PodcastShowShelf } from '@ValenceScreens/components/PodcastShowShelf/PodcastShowShelf';
import { MUSIC_LANES } from '@ValenceScreens/music/musicLanes';
import { useMusicNavigation } from '@ValenceScreens/music/useMusicNavigation';
import { PODCAST_GENRES } from '@ValenceScreens/podcasts/PODCAST_GENRES';
import { useLoadsMoreNearTheEnd } from '@ValenceScreens/scrolling/useLoadsMoreNearTheEnd';
import { SeeAllButton } from '@ValenceScreens/components/SeeAllButton/SeeAllButton';
import { PodcastGenreShelf } from './components/PodcastGenreShelf/PodcastGenreShelf';
import { say } from '@ValenceI18n/say';
import type { PodcastsViewProps } from './PodcastsView.types';

const EVERY = '';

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
  const genre = chart === 'top' ? null : chart;
  const isRows = chart === null;
  const [query, setQuery] = useState('');
  const [shelves, setShelves] = useState(SHELVES_AT_ONCE);
  const { open } = useMusicNavigation();
  const isSearching = query.trim() !== '';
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
    <div className="flex flex-col gap-10 pt-6 pb-12">
      <header className={`flex flex-col gap-4 ${MUSIC_LANES.page}`}>
        <h1 className="text-4xl font-bold tracking-tight text-text">{say('common.podcasts')}</h1>

        <div className="flex flex-wrap items-center gap-2">
          <TextField
            label={say('screens.podcasts.searchPodcasts')}
            isLabelHidden
            isPill
            type="search"
            size="md"
            icon={<Icon of={SearchIcon} size={16} />}
            placeholder={say('screens.podcasts.searchPodcasts')}
            value={query}
            onValueChange={setQuery}
            className="w-full sm:w-auto sm:min-w-0 sm:max-w-80 sm:flex-[1_1_14rem]"
          />

          <div className={JOINED_LOOKS.track}>
            <OptionMenu
              label={say('screens.podcasts.chooseACategory')}
              triggerShape="segment"
              align="start"
              trigger={
                <>
                  <Icon of={TagIcon} size={16} />
                  {chosen?.label ?? say('screens.podcasts.everyCategory')}
                </>
              }
              groups={[
                {
                  name: say('common.categories'),
                  options: [
                    { id: EVERY, label: say('screens.podcasts.everyCategory') },
                    ...genres.map((one) => ({ id: one.id, label: one.label })),
                  ],
                  selectedId: genre ?? EVERY,
                  onSelect: (id) => {
                    const picked = PodcastGenreSchema.safeParse(id);

                    setQuery('');
                    open(
                      picked.success
                        ? { kind: 'podcasts', chart: picked.data }
                        : { kind: 'podcasts' },
                    );
                  },
                },
              ]}
            />
          </div>
        </div>
      </header>

      {isSearching ? (
        found.data === undefined && found.isFetching ? (
          <Spinner isPageCentered label={say('screens.podcasts.searchingPodcasts')} />
        ) : (
          <PodcastShowShelf
            heading={say('screens.podcasts.showsFound')}
            layout="grid"
            shows={found.data ?? []}
          />
        )
      ) : top.isPending && (!isRows || mine.isPending) ? (
        <Spinner isPageCentered label={say('screens.podcasts.readingThePodcasts')} />
      ) : (
        <>
          {isRows ? (
            <>
              <PodcastEpisodeShelf
                heading={say('common.continueListening')}
                episodes={mine.data?.continuing ?? []}
              />
              <PodcastEpisodeShelf
                heading={say('common.newEpisodes')}
                episodes={mine.data?.newest ?? []}
              />
              <PodcastShowShelf
                heading={say('screens.podcasts.yourShows')}
                shows={mine.data?.shows ?? []}
              />
            </>
          ) : null}
          {top.isError || (top.data !== undefined && topShows.length === 0) ? (
            <CouldNotRead
              said={say('common.theTopPodcastsCouldNotBeRead')}
              isTryingAgain={top.isFetching}
              onTryAgain={() => {
                void top.refetch();
              }}
            />
          ) : top.isPending ? (
            <Spinner isPageCentered label={say('screens.podcasts.readingThePodcasts')} />
          ) : (
            <PodcastShowShelf
              heading={chosen?.label ?? say('common.topPodcasts')}
              layout={isRows ? 'rail' : 'grid'}
              shows={topShows}
              {...(isRows
                ? {
                    action: (
                      <SeeAllButton
                        what={say('common.topPodcasts')}
                        view={{ kind: 'podcasts', chart: 'top' }}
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
            <CouldNotRead
              said={say('common.theTopPodcastsCouldNotBeRead')}
              isTryingAgain={top.isFetchingNextPage}
              onTryAgain={() => {
                void top.fetchNextPage();
              }}
            />
          ) : top.hasNextPage ? (
            <div ref={endOfTop} className="flex justify-center">
              <Spinner label={say('screens.podcasts.loadingMorePodcasts')} />
            </div>
          ) : null}
        </>
      )}
    </div>
  );
};

PodcastsView.displayName = 'PodcastsView';

export { PodcastsView };
