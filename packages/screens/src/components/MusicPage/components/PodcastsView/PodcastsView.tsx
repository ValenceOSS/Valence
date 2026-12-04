import { useState } from 'react';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { Search as SearchIcon } from '@keyline-icons/react';
import { Icon } from '@ValenceUI/Icon';
import { Spinner } from '@ValenceUI/Spinner';
import { CouldNotRead } from '@ValenceUI/CouldNotRead';
import { TextField } from '@ValenceUI/TextField';
import { podcastQueries } from '@ValenceClient/query/podcastQueries';
import { PodcastEpisodeShelf } from '@ValenceScreens/components/PodcastEpisodeShelf/PodcastEpisodeShelf';
import { PodcastShowShelf } from '@ValenceScreens/components/PodcastShowShelf/PodcastShowShelf';
import { MUSIC_LANES } from '@ValenceScreens/music/musicLanes';
import { useLoadsMoreNearTheEnd } from '@ValenceScreens/scrolling/useLoadsMoreNearTheEnd';
import { say } from '@ValenceI18n/say';

/**
 * Podcasts: the episodes somebody is partway through, the newest from the shows they follow, those
 * shows, and the shows listened to most in this server's country from Apple's directory, as a grid
 * that loads more as it is scrolled. A search shows every show that matches instead.
 */
const PodcastsView = () => {
  const [query, setQuery] = useState('');
  const isSearching = query.trim() !== '';
  const mine = useQuery(podcastQueries.mine());
  const top = useInfiniteQuery({ ...podcastQueries.top(), enabled: !isSearching });
  const endOfTop = useLoadsMoreNearTheEnd(top.hasNextPage, top.isFetchingNextPage, () => {
    void top.fetchNextPage();
  });
  const found = useQuery(podcastQueries.search(query.trim()));
  const topShows = (top.data?.pages ?? []).flatMap((page) => page.shows);

  return (
    <div className="flex flex-col gap-10 pt-6 pb-12">
      <header className={`flex flex-col gap-4 ${MUSIC_LANES.page}`}>
        <h1 className="text-4xl font-bold tracking-tight text-text">{say('common.podcasts')}</h1>
        <TextField
          label={say('screens.podcasts.searchPodcasts')}
          isLabelHidden
          isPill
          type="search"
          icon={<Icon of={SearchIcon} size={16} />}
          placeholder={say('screens.podcasts.searchPodcasts')}
          value={query}
          onValueChange={setQuery}
        />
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
      ) : top.isPending && mine.isPending ? (
        <Spinner isPageCentered label={say('screens.podcasts.readingThePodcasts')} />
      ) : (
        <>
          <PodcastEpisodeShelf
            heading={say('common.continueListening')}
            episodes={mine.data?.continuing ?? []}
          />
          <PodcastEpisodeShelf
            heading={say('screens.podcasts.newEpisodes')}
            episodes={mine.data?.newest ?? []}
          />
          <PodcastShowShelf
            heading={say('screens.podcasts.yourShows')}
            shows={mine.data?.shows ?? []}
          />
          {top.isError || (top.data !== undefined && topShows.length === 0) ? (
            <CouldNotRead
              said={say('screens.podcasts.theTopPodcastsCouldNotBeRead')}
              isTryingAgain={top.isFetching}
              onTryAgain={() => {
                void top.refetch();
              }}
            />
          ) : top.isPending ? (
            <Spinner isPageCentered label={say('screens.podcasts.readingThePodcasts')} />
          ) : (
            <PodcastShowShelf
              heading={say('screens.podcasts.topPodcasts')}
              layout="grid"
              shows={topShows}
            />
          )}
          {top.hasNextPage ? (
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
