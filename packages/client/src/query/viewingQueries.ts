import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query';
import { fetchWatchProgress } from '@ValenceClient/playback/watchProgress';
import { fetchUpNext } from '@ValenceClient/library/fetchUpNext';
import { fetchBecauseYouWatched } from '@ValenceClient/library/fetchBecauseYouWatched';
import { fetchFavourites, fetchKeptBooks } from '@ValenceClient/library/fetchFavourites';
import { fetchHidden } from '@ValenceClient/library/fetchHidden';
import { fetchRatings, fetchHouseholdRating } from '@ValenceClient/library/fetchRatings';
import type { RatingSubject } from '@ValenceClient/library/fetchRatings';
import { fetchHistory, fetchHistorySummary, A_PAGE } from '@ValenceClient/history/fetchHistory';
import type { Viewing } from '@ValenceContracts/schemas/Viewing';
import type { HistorySummaryRange } from '@ValenceContracts/schemas/HistorySummary';

const VIEWING = ['viewing'] as const;

const BECAUSE_YOU_WATCHED_KEPT_FOR_MS = 5 * 60 * 1000;

/**
 * How far through everything this viewer is.
 *
 * Held once rather than fetched by the root and threaded into every card, rail and dialog that shows
 * a progress line. A screen that reports progress invalidates this key and every one of them
 * catches up, which is what it was doing by hand with a callback passed down five levels.
 *
 * Not keyed by who is watching, because the server answers for whoever the session belongs to and a
 * rail drawing a progress line has no business knowing whose it is. Signing in as somebody else
 * throws the whole of this away rather than holding two answers at once.
 *
 * @returns The query.
 */
const progress = () =>
  queryOptions({
    queryKey: [...VIEWING, 'progress'],
    queryFn: () => fetchWatchProgress(),
  });

/**
 * The next episode of each programme this viewer is part way through. Kept under how far through
 * everything they are, so whatever tells that to catch up after something is watched tells this too.
 *
 * @returns The query.
 */
const upNext = () =>
  queryOptions({
    queryKey: [...VIEWING, 'progress', 'up-next'],
    queryFn: () => fetchUpNext(),
  });

/**
 * Rows of titles like those this viewer watched lately. Kept apart from how far through everything
 * they are, which a player reports every few seconds, and read again when a few minutes old, since
 * what somebody watched changes far more slowly than where they are in it.
 *
 * @param isWanted - Whether to ask, which waits on the server saying it can answer.
 * @returns The query.
 */
const becauseYouWatched = (isWanted: boolean) =>
  queryOptions({
    queryKey: [...VIEWING, 'because-you-watched'],
    queryFn: () => fetchBecauseYouWatched(),
    enabled: isWanted,
    staleTime: BECAUSE_YOU_WATCHED_KEPT_FOR_MS,
  });

/**
 * What this viewer has kept.
 *
 * @param profileId - Whose list.
 * @returns The query.
 */
const favourites = (profileId: string | null) =>
  queryOptions({
    queryKey: [...VIEWING, 'favourites', profileId],
    queryFn: () => fetchFavourites(),
    enabled: profileId !== null,
  });

/**
 * What this viewer has given stars to.
 *
 * @param profileId - Whose stars.
 * @returns The query.
 */
const ratings = (profileId: string | null) =>
  queryOptions({
    queryKey: [...VIEWING, 'ratings', profileId],
    queryFn: () => fetchRatings(),
    enabled: profileId !== null,
  });

/**
 * What the household thinks of one thing, which is a different question from what you think of it.
 *
 * @param subject - The item or the programme, or null where nothing is open.
 * @returns The query.
 */
const household = (subject: RatingSubject | null) =>
  queryOptions({
    queryKey: [...VIEWING, 'household', subject],
    queryFn: () => fetchHouseholdRating(subject ?? { mediaId: '' }),
    enabled: subject !== null,
  });

/**
 * What has been watched here lately, a page at a time.
 *
 * The pages already read are kept, so somebody who asked for more, opened something and came back
 * does not have to ask for more again — which is the whole point of the list living in the cache
 * rather than in the panel drawing it.
 *
 * @returns The query.
 */
const history = () =>
  infiniteQueryOptions({
    queryKey: [...VIEWING, 'history'],
    queryFn: ({ pageParam }) => fetchHistory(pageParam),
    initialPageParam: 0,
    getNextPageParam: (last: Viewing[], all: Viewing[][]) =>
      last.length < A_PAGE ? undefined : all.reduce((count, page) => count + page.length, 0),
  });

/**
 * What this viewer has watched, heard and read over a range, summed up. Kept under the history, so forgetting
 * something there sums it up again.
 *
 * @param range - How far back to sum up.
 * @returns The query.
 */
const summary = (range: HistorySummaryRange) =>
  queryOptions({
    queryKey: [...VIEWING, 'history', 'summary', range],
    queryFn: () => fetchHistorySummary(range),
  });

/**
 * What this viewer has hidden from themselves, which the profile page lists so they can bring it
 * back.
 *
 * Keyed by who is watching, because it is the one list here that differs between two people on the
 * same account and is drawn for them by name. Held off until the face is known rather than asked for
 * against nobody.
 *
 * @param profileId - Whose list to read.
 * @returns The query.
 */
const hidden = (profileId: string | null) =>
  queryOptions({
    queryKey: [...VIEWING, 'hidden', profileId],
    queryFn: () => fetchHidden(),
    enabled: profileId !== null,
  });

/**
 * Which books this viewer has kept. Asked of the same list as everything else they kept, under a
 * key of its own so keeping a book redraws only what shows books.
 *
 * @param profileId - Whose list.
 * @returns The query.
 */
const keptBooks = (profileId: string | null) =>
  queryOptions({
    queryKey: [...VIEWING, 'keptBooks', profileId],
    queryFn: () => fetchKeptBooks(),
    enabled: profileId !== null,
  });

const viewingQueries = {
  progress,
  upNext,
  becauseYouWatched,
  favourites,
  keptBooks,
  ratings,
  household,
  history,
  summary,
  hidden,
  key: VIEWING,
};

export { viewingQueries };
