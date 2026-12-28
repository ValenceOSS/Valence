import { useCallback, useMemo, useState } from 'react';
import { keepPreviousData, useQueries, useQuery } from '@tanstack/react-query';
import { libraryQueries } from '@ValenceClient/query/libraryQueries';
import { collectionQueries } from '@ValenceClient/query/collectionQueries';
import { streamQueries } from '@ValenceClient/query/streamQueries';
import { viewingQueries } from '@ValenceClient/query/viewingQueries';
import { pluginQueries } from '@ValenceClient/query/pluginQueries';
import { rowsFromPlugins } from '@ValenceClient/library/rowsFromPlugins';
import { kidsHomeRows } from '@ValenceClient/library/kidsHomeRows';
import { favouriteShowsOf } from '@ValenceClient/library/favouriteShowsOf';
import { carryingOn } from '@ValenceClient/library/carryingOn';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { HOME_ROW_SIZE } from '@ValenceContracts/constants/HOME_ROW_SIZE';
import { isOnContinueWatching } from '@ValenceContracts/schemas/WatchProgress';
import type { Rail } from '@ValenceClient/library/groupIntoRails';
import type { MediaSummary } from '@ValenceContracts/schemas/Library';
import type { WatchProgress } from '@ValenceContracts/schemas/WatchProgress';

const RESUMING_READ = HOME_ROW_SIZE.most * 2;

const WATCHED_READ = 60;

const FAVOURITE_SHOWS = 3;

const YOUR_SHOWS = 8;

const COLLECTION_ROWS = 4;

const NOTHING: readonly MediaSummary[] = [];

/**
 * Nothing to do, since a kids’ front page has no more rows to ask for.
 */
const noMore = (): void => undefined;

/**
 * Keeps only what the rows read from a set of questions, each one's answer and whether it is still
 * being asked, so the set stays the same object until one of those changes.
 *
 * @param results - The questions, as asked.
 * @returns Each one's answer, and whether it is still being read.
 */
const answersOf = <Data>(
  results: readonly { data: Data | undefined; isLoading: boolean }[],
): { data: Data | undefined; isLoading: boolean }[] =>
  results.map(({ data, isLoading }) => ({ data, isLoading }));

/**
 * Orders what somebody has watched by when they last did, latest first.
 *
 * @param left - One thing they watched.
 * @param right - The other.
 * @returns A comparison to sort by.
 */
const byLatest = (left: WatchProgress, right: WatchProgress): number =>
  Date.parse(right.updatedAt) - Date.parse(left.updatedAt);

/**
 * Asks the server for a kids’ front page's rows and puts them together: carrying on, the
 * programmes they watch most, the collections they may see, the best programmes and films they may
 * see, and the rows of any plugin that may serve them, with no endless rows beneath.
 *
 * @param viewerId - Whose front page it is, or null while that is not yet known, which waits to ask.
 * @param watchable - The libraries holding something to watch.
 * @param progress - How far through each thing this viewer is.
 * @param isActive - Whether the rows are wanted at all, which they are not while somebody searches.
 * @param isProgressKnown - Whether that progress has arrived, since it decides their favourites.
 * @returns The rows; whether the first of them are still being read; and, the same as any front
 *   page offers, that there are never more to ask for.
 */
const useKidsHomeRows = (
  viewerId: string | null,
  watchable: readonly string[],
  progress: Map<string, WatchProgress>,
  isActive: boolean,
  isProgressKnown: boolean,
): {
  rails: Rail[];
  isReading: boolean;
  hasMore: boolean;
  isReadingMore: boolean;
  showMore: () => void;
} => {
  const canAsk = isActive && viewerId !== null && watchable.length > 0;
  const isWatchable = useCallback(
    (media: MediaSummary) => watchable.includes(media.libraryId),
    [watchable],
  );

  const hasStreams = useServerHas('streams.fromSources');
  const streamed = useQuery(streamQueries.library(canAsk && hasStreams === true));
  const viewable = useMemo(
    () => (streamed.data === undefined ? watchable : [...watchable, streamed.data]),
    [watchable, streamed.data],
  );

  const resumingIds = useMemo(
    () =>
      [...progress.values()]
        .filter(isOnContinueWatching)
        .sort(byLatest)
        .slice(0, RESUMING_READ)
        .map((one) => one.mediaId),
    [progress],
  );

  const resuming = useQuery({
    ...libraryQueries.across(viewable, { ids: resumingIds, limit: RESUMING_READ }),
    enabled: canAsk && resumingIds.length > 0,
    placeholderData: keepPreviousData,
  });

  const hasUpNext = useServerHas('library.upNext');
  const upNext = useQuery({ ...viewingQueries.upNext(), enabled: canAsk && hasUpNext === true });

  const watchedIds = useMemo(
    () =>
      [...progress.values()]
        .sort(byLatest)
        .slice(0, WATCHED_READ)
        .map((one) => one.mediaId),
    [progress],
  );

  const watched = useQuery({
    ...libraryQueries.across(watchable, { ids: watchedIds, limit: WATCHED_READ }),
    enabled: canAsk && isProgressKnown && watchedIds.length > 0,
    placeholderData: keepPreviousData,
  });

  const loved = useMemo(
    () => favouriteShowsOf((watched.data ?? NOTHING).filter(isWatchable), progress, YOUR_SHOWS),
    [watched.data, isWatchable, progress],
  );
  const favourites = useMemo(() => loved.slice(0, FAVOURITE_SHOWS), [loved]);

  const favouriteShows = useQueries({
    queries: favourites.map(({ libraryId, showId }) => ({
      ...libraryQueries.show(libraryId, showId),
      enabled: canAsk,
    })),
    combine: answersOf,
  });

  const everyCollection = useQuery({ ...collectionQueries.all(), enabled: canAsk });

  const chosenCollections = useMemo(
    () =>
      (everyCollection.data ?? [])
        .filter((one) => one.entryCount >= HOME_ROW_SIZE.fewest)
        .slice(0, COLLECTION_ROWS),
    [everyCollection.data],
  );

  const collections = useQueries({
    queries: chosenCollections.map((one) => ({
      ...collectionQueries.one(one.id),
      enabled: canAsk,
    })),
    combine: answersOf,
  });

  const bestShows = useQuery({
    ...libraryQueries.across(watchable, {
      kind: 'shows',
      order: 'rated',
      limit: HOME_ROW_SIZE.most,
      showsOnce: true,
      forHome: true,
    }),
    enabled: canAsk,
  });

  const bestFilms = useQuery({
    ...libraryQueries.across(watchable, {
      kind: 'films',
      order: 'rated',
      limit: HOME_ROW_SIZE.most,
      forHome: true,
    }),
    enabled: canAsk,
  });

  const hasPluginRows = useServerHas('profiles.childPlugins');
  const fromPlugins = useQuery({
    ...pluginQueries.homeRows(),
    enabled: canAsk && hasPluginRows === true,
  });

  const rails = useMemo(
    () =>
      kidsHomeRows({
        yourShows: loved.map(({ lastWatched }) => lastWatched),
        resuming: carryingOn(
          (resumingIds.length > 0 ? resuming.data : undefined) ?? NOTHING,
          progress,
          upNext.data ?? [],
        ),
        favourites: favourites.flatMap(({ showId, lastWatched }, at) => {
          const show = favouriteShows[at]?.data;

          return show === null || show === undefined
            ? []
            : [
                {
                  showId,
                  title: show.title,
                  episodes: show.seasons.flatMap((season) => season.episodes),
                  lastWatchedId: lastWatched.id,
                },
              ];
        }),
        collections: chosenCollections.flatMap((one, at) => {
          const detail = collections[at]?.data;

          return detail === undefined
            ? []
            : [
                {
                  id: one.id,
                  name: one.name,
                  items: detail.entries.map((entry) => entry.media).filter(isWatchable),
                },
              ];
        }),
        shows: [...(bestShows.data ?? NOTHING)],
        films: [...(bestFilms.data ?? NOTHING)],
        fromPlugins: rowsFromPlugins(fromPlugins.data?.rows, watchable),
      }),
    [
      resumingIds,
      resuming.data,
      progress,
      upNext.data,
      loved,
      favourites,
      favouriteShows,
      chosenCollections,
      collections,
      isWatchable,
      bestShows.data,
      bestFilms.data,
      fromPlugins.data,
      watchable,
    ],
  );

  const isReadingFirst =
    canAsk &&
    (!isProgressKnown ||
      resuming.isLoading ||
      upNext.isLoading ||
      watched.isLoading ||
      favouriteShows.some((one) => one.isLoading) ||
      everyCollection.isLoading ||
      collections.some((one) => one.isLoading) ||
      bestShows.isLoading ||
      bestFilms.isLoading);

  const [hasDrawn, setHasDrawn] = useState(false);

  if (!hasDrawn && canAsk && !isReadingFirst) {
    setHasDrawn(true);
  }

  return {
    rails,
    isReading: !hasDrawn && isReadingFirst,
    hasMore: false,
    isReadingMore: false,
    showMore: noMore,
  };
};

export { useKidsHomeRows };
