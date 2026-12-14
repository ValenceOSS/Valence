import { QueryClient } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { viewingQueries } from './viewingQueries';

const fetchWatchProgress = vi.hoisted(() => vi.fn());
const fetchFavourites = vi.hoisted(() => vi.fn());
const fetchRatings = vi.hoisted(() => vi.fn());
const fetchHouseholdRating = vi.hoisted(() => vi.fn());
const fetchHistory = vi.hoisted(() => vi.fn());
const fetchHistorySummary = vi.hoisted(() => vi.fn());
const fetchUpNext = vi.hoisted(() => vi.fn());
const fetchBecauseYouWatched = vi.hoisted(() => vi.fn());

vi.mock('@ValenceClient/playback/watchProgress', () => ({ fetchWatchProgress }));
vi.mock('@ValenceClient/library/fetchFavourites', () => ({ fetchFavourites }));
vi.mock('@ValenceClient/library/fetchRatings', () => ({ fetchRatings, fetchHouseholdRating }));
vi.mock('@ValenceClient/history/fetchHistory', () => ({
  fetchHistory,
  fetchHistorySummary,
  A_PAGE: 2,
}));
vi.mock('@ValenceClient/library/fetchUpNext', () => ({ fetchUpNext }));
vi.mock('@ValenceClient/library/fetchBecauseYouWatched', () => ({ fetchBecauseYouWatched }));

const aCache = (): QueryClient =>
  new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });

const aViewing = (id: string) => ({ id });

beforeEach(() => {
  vi.clearAllMocks();

  fetchWatchProgress.mockResolvedValue([{ mediaId: 'arrival' }]);
  fetchFavourites.mockResolvedValue(['arrival']);
  fetchRatings.mockResolvedValue([{ mediaId: 'arrival', stars: 4 }]);
  fetchHouseholdRating.mockResolvedValue({ average: 4, count: 1 });
  fetchHistory.mockResolvedValue([aViewing('one'), aViewing('two')]);
  fetchUpNext.mockResolvedValue([{ lastWatchedAt: '2026-10-02T00:00:00.000Z' }]);
  fetchBecauseYouWatched.mockResolvedValue([{ watched: { title: 'One' }, items: [] }]);
});

describe('viewingQueries', () => {
  it('asks how far through everything this viewer is, without asking whose it is', async () => {
    await expect(aCache().fetchQuery(viewingQueries.progress())).resolves.toEqual([
      { mediaId: 'arrival' },
    ]);

    expect(viewingQueries.progress().queryKey).toEqual(['viewing', 'progress']);
  });

  it('asks what comes next, kept under progress so it catches up whenever that does', async () => {
    const cache = aCache();

    await cache.fetchQuery(viewingQueries.progress());
    await cache.fetchQuery(viewingQueries.upNext());
    await cache.invalidateQueries({ queryKey: viewingQueries.progress().queryKey });

    expect(viewingQueries.upNext().queryKey).toEqual(['viewing', 'progress', 'up-next']);
    expect(cache.getQueryState(viewingQueries.upNext().queryKey)?.isInvalidated).toBe(true);
  });

  it('asks for rows like what was watched once the server can say, apart from progress', async () => {
    const cache = aCache();

    expect(viewingQueries.becauseYouWatched(false).enabled).toBe(false);

    await expect(cache.fetchQuery(viewingQueries.becauseYouWatched(true))).resolves.toEqual([
      { watched: { title: 'One' }, items: [] },
    ]);
    await cache.invalidateQueries({ queryKey: viewingQueries.progress().queryKey });

    expect(
      cache.getQueryState(viewingQueries.becauseYouWatched(true).queryKey)?.isInvalidated,
    ).toBe(false);
  });

  it('asks for what somebody kept and what they gave stars to', async () => {
    const cache = aCache();

    await expect(cache.fetchQuery(viewingQueries.favourites('watcher'))).resolves.toEqual([
      'arrival',
    ]);

    await expect(cache.fetchQuery(viewingQueries.ratings('watcher'))).resolves.toEqual([
      { mediaId: 'arrival', stars: 4 },
    ]);
  });

  it('asks nothing where nobody is watching', () => {
    expect(viewingQueries.favourites(null).enabled).toBe(false);
    expect(viewingQueries.ratings(null).enabled).toBe(false);
    expect(viewingQueries.household(null).enabled).toBe(false);
  });

  it('asks what the household gave one thing', async () => {
    await expect(
      aCache().fetchQuery(viewingQueries.household({ mediaId: 'arrival' })),
    ).resolves.toEqual({ average: 4, count: 1 });
  });

  it('keeps the summary under the history, so forgetting something sums it up again', async () => {
    const cache = aCache();

    fetchHistorySummary.mockResolvedValue({ secondsWatched: 60 });
    await cache.fetchQuery(viewingQueries.summary('all'));
    await cache.invalidateQueries({ queryKey: viewingQueries.history().queryKey });

    expect(fetchHistorySummary).toHaveBeenCalledWith('all');
    expect(cache.getQueryState(viewingQueries.summary('all').queryKey)?.isInvalidated).toBe(true);
  });

  it('reads the history a page at a time, from where the last page ended', async () => {
    const held = await aCache().fetchInfiniteQuery({ ...viewingQueries.history(), pages: 2 });

    expect(held.pages).toHaveLength(2);
    expect(fetchHistory).toHaveBeenNthCalledWith(1, 0);
    expect(fetchHistory).toHaveBeenNthCalledWith(2, 2);
  });

  it('stops asking for more once a page came back short', async () => {
    fetchHistory.mockResolvedValue([aViewing('one')]);

    const held = await aCache().fetchInfiniteQuery({ ...viewingQueries.history(), pages: 3 });

    expect(held.pages).toHaveLength(1);
    expect(fetchHistory).toHaveBeenCalledTimes(1);
  });
});
