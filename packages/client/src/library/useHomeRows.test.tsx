import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { useHomeRows } from './useHomeRows';
import type { ReactNode } from 'react';
import type { MediaSummary } from '@ValenceContracts/schemas/Library';
import type { WatchProgress } from '@ValenceContracts/schemas/WatchProgress';

const {
  shelvesMock,
  itemsMock,
  facetsMock,
  favouritesMock,
  ratingsMock,
  upNextMock,
  becauseMock,
  serverHasMock,
  pickedMock,
  seasonalMock,
  seasonMock,
  streamedLibraryMock,
  pluginRowsMock,
} = vi.hoisted(() => ({
  seasonalMock: vi.fn<(season: string, limit: number) => Promise<MediaSummary[]>>(),
  seasonMock: vi.fn<() => 'christmas' | 'halloween' | null>(),
  pluginRowsMock: vi.fn(),
  shelvesMock: vi.fn(),
  streamedLibraryMock: vi.fn<() => Promise<string>>(),
  serverHasMock: vi.fn<(feature: string) => boolean | null>(),
  upNextMock: vi.fn(),
  becauseMock: vi.fn(),
  itemsMock:
    vi.fn<
      (
        libraryId: string,
        options: { order?: string; minRating?: number; genre?: string; ids?: string[] },
      ) => Promise<{ items: MediaSummary[]; total: number }>
    >(),
  facetsMock: vi.fn(),
  favouritesMock: vi.fn(),
  ratingsMock: vi.fn(),
  pickedMock: vi.fn<(limit: number) => Promise<MediaSummary[]>>(),
}));

vi.mock('@ValenceClient/about/useServerHas', () => ({ useServerHas: serverHasMock }));
vi.mock('@ValenceClient/library/fetchLibrary', async () => {
  const { askedOfEachLibrary } = await import('@ValenceClient/testing/askedOfEachLibrary');

  return { fetchLibraryItems: itemsMock, fetchItemsAcross: askedOfEachLibrary(itemsMock) };
});
vi.mock('@ValenceClient/library/fetchFacets', () => ({ fetchFacets: facetsMock }));
vi.mock('@ValenceClient/library/fetchHomeShelves', () => ({ fetchHomeShelves: shelvesMock }));
vi.mock('@ValenceClient/streams/fetchStreamedLibrary', () => ({
  fetchStreamedLibrary: streamedLibraryMock,
}));
vi.mock('@ValenceClient/library/fetchUpNext', () => ({ fetchUpNext: upNextMock }));
vi.mock('@ValenceClient/plugins/fetchPluginHomeRows', () => ({
  fetchPluginHomeRows: pluginRowsMock,
}));
vi.mock('@ValenceClient/library/fetchPickedForYou', () => ({ fetchPickedForYou: pickedMock }));
vi.mock('@ValenceClient/library/fetchSeasonalFilms', () => ({ fetchSeasonalFilms: seasonalMock }));
vi.mock('@ValenceClient/library/seasonOn', () => ({ seasonOn: seasonMock }));
vi.mock('@ValenceClient/library/fetchBecauseYouWatched', () => ({
  fetchBecauseYouWatched: becauseMock,
}));
vi.mock('@ValenceClient/library/fetchFavourites', () => ({
  fetchFavourites: favouritesMock,
  setFavourite: vi.fn(),
}));
vi.mock('@ValenceClient/library/fetchRatings', () => ({
  fetchRatings: ratingsMock,
  fetchHouseholdRating: vi.fn(),
  setRating: vi.fn(),
}));

const VIEWER = 'viewer-1';

const LIBRARY = '3f2504e0-4f89-41d3-9a0c-0305e82c3301';

/**
 * A film, in the genres given.
 */
const film = (id: string, genres: string[] = [], rating = 7): MediaSummary => ({
  id,
  libraryId: LIBRARY,
  title: id,
  year: 2020,
  durationSeconds: 7200,
  width: 1920,
  height: 1080,
  videoCodec: 'hevc',
  videoRange: 'SDR',
  addedAt: '2026-08-10T00:00:00.000Z',
  hasPoster: false,
  hasBackdrop: false,
  hasLogo: false,
  seriesId: null,
  genres,
  rating,
});

/**
 * As many films as asked for, all in the one genre.
 */
const films = (prefix: string, count: number, genre = prefix): MediaSummary[] =>
  Array.from({ length: count }, (_, at) => film(`${prefix}-${at.toString()}`, [genre]));

/**
 * Somebody half-way through a film.
 */
const halfWay = (mediaId: string): WatchProgress => ({
  mediaId,
  positionSeconds: 3600,
  durationSeconds: 7200,
  isFinished: false,
  updatedAt: '2026-09-01T00:00:00.000Z',
});

/**
 * Draws the hook inside a cache of its own.
 */
const inACache = ({ children }: { children: ReactNode }) => <CacheScope>{children}</CacheScope>;

/**
 * The rows drawn, by id, leaving out those that come round again once every row has been shown.
 */
const firstTime = (rails: readonly { id: string }[]): string[] =>
  rails.map((rail) => rail.id).filter((id) => !id.startsWith('again:'));

/**
 * A library that answers each question the rows ask with the films given for it.
 */
const aLibrary = (answers: {
  recent?: MediaSummary[];
  acclaimed?: MediaSummary[];
  byGenre?: Record<string, MediaSummary[]>;
  byId?: MediaSummary[];
}) => {
  itemsMock.mockImplementation(
    (
      _libraryId: string,
      options: { order?: string; minRating?: number; genre?: string; ids?: string[] },
    ) => {
      const items =
        options.ids !== undefined
          ? (answers.byId ?? []).filter((media) => options.ids?.includes(media.id) === true)
          : options.genre !== undefined
            ? (answers.byGenre?.[options.genre] ?? [])
            : options.minRating !== undefined
              ? (answers.acclaimed ?? [])
              : (answers.recent ?? []);

      return Promise.resolve({ items, total: items.length });
    },
  );
};

beforeEach(() => {
  itemsMock.mockReset();
  facetsMock.mockReset();
  favouritesMock.mockReset();
  ratingsMock.mockReset();
  upNextMock.mockReset();
  upNextMock.mockResolvedValue([]);
  becauseMock.mockReset();
  becauseMock.mockResolvedValue([]);
  serverHasMock.mockReset();
  serverHasMock.mockImplementation(
    (feature) => feature !== 'library.homeShelves' && feature !== 'library.pickedForYou',
  );
  pickedMock.mockReset();
  pickedMock.mockResolvedValue([]);
  seasonalMock.mockReset();
  seasonalMock.mockResolvedValue([]);
  seasonMock.mockReset();
  seasonMock.mockReturnValue(null);
  streamedLibraryMock.mockReset();
  streamedLibraryMock.mockResolvedValue('streamed-library');
  pluginRowsMock.mockReset();
  pluginRowsMock.mockResolvedValue({ rows: [] });

  facetsMock.mockResolvedValue({ genres: [], decades: [], maxRating: 10 });
  favouritesMock.mockResolvedValue([]);
  ratingsMock.mockResolvedValue([]);
  aLibrary({});
});

describe('useHomeRows', () => {
  it('asks for no favourites or ratings until it knows whose page it is', async () => {
    const { result } = renderHook(() => useHomeRows(null, [LIBRARY], new Map(), false, true), {
      wrapper: inACache,
    });

    await waitFor(() => {
      expect(result.current.isReading).toBe(false);
    });

    expect(favouritesMock).not.toHaveBeenCalled();
    expect(ratingsMock).not.toHaveBeenCalled();
  });

  it('asks for nothing while somebody is searching, since the rows are not wanted then', async () => {
    const { result } = renderHook(() => useHomeRows(VIEWER, [LIBRARY], new Map(), false, true), {
      wrapper: inACache,
    });

    await waitFor(() => {
      expect(result.current.isReading).toBe(false);
    });

    expect(itemsMock).not.toHaveBeenCalled();
    expect(result.current.rails).toEqual([]);
  });

  it('lays the rows out as carrying on, new, suggested, acclaimed, and then genres', async () => {
    const watching = film('watching', ['Drama']);

    facetsMock.mockResolvedValue({ genres: ['Comedy', 'Drama'], decades: [], maxRating: 10 });
    aLibrary({
      recent: films('new', 5, 'Comedy'),
      acclaimed: films('great', 5, 'Comedy'),
      byGenre: { Drama: films('drama', 5, 'Drama'), Comedy: films('comedy', 5, 'Comedy') },
      byId: [watching],
    });

    const { result } = renderHook(
      () =>
        useHomeRows(VIEWER, [LIBRARY], new Map([['watching', halfWay('watching')]]), true, true),
      { wrapper: inACache },
    );

    await waitFor(() => {
      expect(result.current.rails.map((rail) => rail.id)).toEqual([
        'resume',
        'recent',
        'picked',
        'acclaimed',
        'genre:Drama',
        'genre:Comedy',
      ]);
    });
  });

  it('draws the films of the season below what is new, from the libraries being shown', async () => {
    seasonMock.mockReturnValue('christmas');
    aLibrary({ recent: films('new', 5) });
    seasonalMock.mockResolvedValue([
      ...films('festive', 4),
      { ...film('elsewhere'), libraryId: 'another-library' },
    ]);

    const { result } = renderHook(() => useHomeRows(VIEWER, [LIBRARY], new Map(), true, true), {
      wrapper: inACache,
    });

    await waitFor(() => {
      expect(firstTime(result.current.rails).slice(0, 2)).toEqual(['recent', 'seasonal:christmas']);
    });
    expect(
      result.current.rails
        .find((rail) => rail.id === 'seasonal:christmas')
        ?.items.map((media) => media.id),
    ).toEqual(films('festive', 4).map((media) => media.id));
    expect(seasonalMock).toHaveBeenCalledWith('christmas', 20);
  });

  it('asks for no seasonal films outside every season, or of a server too old to find them', async () => {
    aLibrary({ recent: films('new', 5) });

    const { result } = renderHook(() => useHomeRows(VIEWER, [LIBRARY], new Map(), true, true), {
      wrapper: inACache,
    });

    await waitFor(() => {
      expect(result.current.isReading).toBe(false);
    });

    seasonMock.mockReturnValue('christmas');
    serverHasMock.mockImplementation(
      (feature) => feature !== 'library.homeShelves' && feature !== 'library.seasonalFilms',
    );

    const later = renderHook(() => useHomeRows(VIEWER, [LIBRARY], new Map(), true, true), {
      wrapper: inACache,
    });

    await waitFor(() => {
      expect(later.result.current.isReading).toBe(false);
    });

    expect(seasonalMock).not.toHaveBeenCalled();
  });

  it('carries on with a film played from a source, read from the hidden library it is kept in', async () => {
    const streamed = { ...film('streamed'), libraryId: 'streamed-library' };

    aLibrary({ byId: [streamed] });

    const { result } = renderHook(
      () =>
        useHomeRows(VIEWER, [LIBRARY], new Map([['streamed', halfWay('streamed')]]), true, true),
      { wrapper: inACache },
    );

    await waitFor(() => {
      expect(result.current.rails[0]?.items.map((item) => item.id)).toEqual(['streamed']);
    });

    expect(itemsMock).toHaveBeenCalledWith(
      'streamed-library',
      expect.objectContaining({ ids: ['streamed'] }),
    );
    expect(itemsMock).not.toHaveBeenCalledWith(
      'streamed-library',
      expect.objectContaining({ order: 'newest' }),
    );
  });

  it('carries on with the next episode of a programme beside what was stopped part way', async () => {
    const next = {
      ...film('next episode'),
      seriesTitle: 'A Show',
      seasonNumber: 1,
      episodeNumber: 3,
    };

    aLibrary({ byId: [film('half watched')] });
    upNextMock.mockResolvedValue([{ episode: next, lastWatchedAt: '2026-09-02T00:00:00.000Z' }]);

    const progress = new Map([['half watched', halfWay('half watched')]]);
    const { result } = renderHook(() => useHomeRows(VIEWER, [LIBRARY], progress, true, true), {
      wrapper: inACache,
    });

    await waitFor(() => {
      expect(
        result.current.rails.find((rail) => rail.id === 'resume')?.items.map((item) => item.id),
      ).toEqual(['next episode', 'half watched']);
    });
  });

  it('never asks a server too old to work out the next episode, and does not wait for it', async () => {
    serverHasMock.mockReturnValue(false);
    aLibrary({ byId: [film('half watched')] });

    const progress = new Map([['half watched', halfWay('half watched')]]);
    const { result } = renderHook(() => useHomeRows(VIEWER, [LIBRARY], progress, true, true), {
      wrapper: inACache,
    });

    await waitFor(() => {
      expect(
        result.current.rails.find((rail) => rail.id === 'resume')?.items.map((item) => item.id),
      ).toEqual(['half watched']);
    });
    expect(upNextMock).not.toHaveBeenCalled();
  });

  it('carries on with the episode watched last however many older things were left part way', async () => {
    const episode = { ...film('zz episode'), seriesTitle: 'A Show', seasonNumber: 1 };
    const older = films('aa', 30);

    itemsMock.mockImplementation((_libraryId, options: { ids?: string[]; limit?: number }) => {
      const items = [...older, episode]
        .filter((media) => options.ids?.includes(media.id) === true)
        .sort((left, right) => left.title.localeCompare(right.title))
        .slice(0, options.limit);

      return Promise.resolve({ items, total: items.length });
    });

    const progress = new Map([
      ...older.map((media) => [media.id, halfWay(media.id)] as const),
      [episode.id, { ...halfWay(episode.id), updatedAt: '2026-09-10T00:00:00.000Z' }],
    ]);
    const { result } = renderHook(() => useHomeRows(VIEWER, [LIBRARY], progress, true, true), {
      wrapper: inACache,
    });

    await waitFor(() => {
      expect(result.current.rails.find((rail) => rail.id === 'resume')?.items[0]?.id).toBe(
        'zz episode',
      );
    });
  });

  it('offers what is like each title watched lately, from the libraries being shown', async () => {
    const elsewhere = { ...film('elsewhere'), libraryId: 'another-library' };

    becauseMock.mockResolvedValue([
      {
        watched: { title: 'A Film', mediaId: 'watched', seriesId: null },
        items: [...films('like', 4), elsewhere],
      },
    ]);

    const { result } = renderHook(() => useHomeRows(VIEWER, [LIBRARY], new Map(), true, true), {
      wrapper: inACache,
    });

    await waitFor(() => {
      expect(
        result.current.rails
          .find((rail) => rail.id === 'because:watched')
          ?.items.map((one) => one.id),
      ).toEqual(['like-0', 'like-1', 'like-2', 'like-3']);
    });
    expect(result.current.rails.find((rail) => rail.id === 'because:watched')?.title).toBe(
      'Because you watched A Film',
    );
  });

  it('draws the rows plugins add, headed with the plugin’s name, from the libraries being shown', async () => {
    const elsewhere = { ...film('elsewhere'), libraryId: 'another-library' };

    pluginRowsMock.mockResolvedValue({
      rows: [
        {
          pluginId: 'trending',
          pluginName: 'Trending',
          rowId: 'hot',
          title: 'Hot right now',
          items: [film('hot-0'), elsewhere],
        },
      ],
    });

    const { result } = renderHook(() => useHomeRows(VIEWER, [LIBRARY], new Map(), true, true), {
      wrapper: inACache,
    });

    await waitFor(() => {
      expect(result.current.rails.find((rail) => rail.id === 'plugin:trending:hot')).toMatchObject({
        title: 'Hot right now, from Trending',
        items: [{ id: 'hot-0' }],
      });
    });
  });

  it('never asks a server too old to have rows from plugins', async () => {
    serverHasMock.mockImplementation(
      (feature) => feature !== 'plugins.homeRows' && feature !== 'library.homeShelves',
    );

    const { result } = renderHook(() => useHomeRows(VIEWER, [LIBRARY], new Map(), true, true), {
      wrapper: inACache,
    });

    await waitFor(() => {
      expect(result.current.isReading).toBe(false);
    });
    expect(pluginRowsMock).not.toHaveBeenCalled();
  });

  it('never asks a server too old to find titles like others', async () => {
    serverHasMock.mockImplementation(
      (feature) => feature !== 'library.likeness' && feature !== 'library.homeShelves',
    );

    const { result } = renderHook(() => useHomeRows(VIEWER, [LIBRARY], new Map(), true, true), {
      wrapper: inACache,
    });

    await waitFor(() => {
      expect(result.current.isReading).toBe(false);
    });
    expect(becauseMock).not.toHaveBeenCalled();
  });

  it('keeps the rows on screen while marking something watched or unwatched is read again', async () => {
    const watching = film('watching', ['Drama']);
    const other = film('other', ['Drama']);
    let answer: (value: { items: MediaSummary[]; total: number }) => void = () => {};

    facetsMock.mockResolvedValue({ genres: ['Drama'], decades: [], maxRating: 10 });
    aLibrary({
      recent: films('new', 5, 'Drama'),
      byGenre: { Drama: films('drama', 5, 'Drama') },
      byId: [watching, other],
    });

    let progress = new Map([
      ['watching', halfWay('watching')],
      ['other', halfWay('other')],
    ]);
    const { result, rerender } = renderHook(
      () => useHomeRows(VIEWER, [LIBRARY], progress, true, true),
      { wrapper: inACache },
    );

    await waitFor(() => {
      expect(result.current.rails.map((rail) => rail.id)).toContain('resume');
    });

    itemsMock.mockImplementation(
      () =>
        new Promise((resolve) => {
          answer = resolve;
        }),
    );

    progress = new Map([['other', halfWay('other')]]);
    rerender();

    expect(result.current.isReading).toBe(false);
    expect(result.current.rails.map((rail) => rail.id)).toContain('resume');

    act(() => {
      answer({ items: [other], total: 1 });
    });
  });

  it('keeps the genres in their order when marking something watched changes what somebody leans towards', async () => {
    const genres = ['Comedy', 'Drama', 'Action', 'Family', 'Crime', 'Mystery', 'Horror'];

    facetsMock.mockResolvedValue({ genres, decades: [], maxRating: 10 });
    aLibrary({
      byGenre: Object.fromEntries(genres.map((genre) => [genre, films(genre, 5)])),
      byId: [film('scary', ['Horror'])],
    });

    let progress = new Map<string, WatchProgress>();
    const { result, rerender } = renderHook(
      () => useHomeRows(VIEWER, [LIBRARY], progress, true, true),
      { wrapper: inACache },
    );

    await waitFor(() => {
      expect(result.current.rails.map((rail) => rail.id)).toEqual(
        genres.slice(0, 6).map((genre) => `genre:${genre}`),
      );
    });

    itemsMock.mockClear();
    progress = new Map([['scary', { ...halfWay('scary'), isFinished: true }]]);
    rerender();

    expect(result.current.isReading).toBe(false);

    await waitFor(() => {
      expect(result.current.rails.map((rail) => rail.id)).toEqual(
        genres.slice(0, 6).map((genre) => `genre:${genre}`),
      );
    });
    expect(itemsMock).not.toHaveBeenCalled();
  });

  it('works out what somebody leans towards again when another profile takes over', async () => {
    facetsMock.mockResolvedValue({ genres: ['Comedy', 'Drama'], decades: [], maxRating: 10 });
    aLibrary({
      byGenre: { Drama: films('drama', 5, 'Drama'), Comedy: films('comedy', 5, 'Comedy') },
      byId: [film('sad', ['Drama'])],
    });

    let progress = new Map<string, WatchProgress>();
    let isProgressKnown = true;
    const { result, rerender } = renderHook(
      () => useHomeRows(VIEWER, [LIBRARY], progress, true, isProgressKnown),
      { wrapper: inACache },
    );

    await waitFor(() => {
      expect(result.current.rails.map((rail) => rail.id)).toEqual(['genre:Comedy', 'genre:Drama']);
    });

    isProgressKnown = false;
    rerender();

    expect(result.current.isReading).toBe(true);

    progress = new Map([['sad', { ...halfWay('sad'), isFinished: true }]]);
    isProgressKnown = true;
    rerender();

    await waitFor(() => {
      expect(result.current.rails.map((rail) => rail.id)).toEqual([
        'picked',
        'genre:Drama',
        'genre:Comedy',
      ]);
    });
  });

  it('works out the next profile’s leanings from what they liked, not from the last profile’s still held', async () => {
    const funny = film('funny', ['Comedy']);
    const sad = film('sad', ['Drama']);
    const answers: ((value: { items: MediaSummary[]; total: number }) => void)[] = [];

    facetsMock.mockResolvedValue({ genres: ['Drama', 'Comedy'], decades: [], maxRating: 10 });
    aLibrary({
      byGenre: { Drama: films('drama', 5, 'Drama'), Comedy: films('comedy', 5, 'Comedy') },
      byId: [funny],
    });

    let progress = new Map([['funny', { ...halfWay('funny'), isFinished: true }]]);
    let isProgressKnown = true;
    const { result, rerender } = renderHook(
      () => useHomeRows(VIEWER, [LIBRARY], progress, true, isProgressKnown),
      { wrapper: inACache },
    );

    await waitFor(() => {
      expect(result.current.rails.map((rail) => rail.id)).toEqual([
        'picked',
        'genre:Comedy',
        'genre:Drama',
      ]);
    });

    const byGenre: Record<string, MediaSummary[]> = {
      Drama: films('drama', 5, 'Drama'),
      Comedy: films('comedy', 5, 'Comedy'),
    };

    itemsMock.mockImplementation(
      (_libraryId: string, options: { ids?: string[]; genre?: string }) => {
        if (options.ids?.includes('sad') === true) {
          return new Promise<{ items: MediaSummary[]; total: number }>((resolve) => {
            answers.push(resolve);
          });
        }

        const items = options.genre === undefined ? [] : (byGenre[options.genre] ?? []);

        return Promise.resolve({ items, total: items.length });
      },
    );

    isProgressKnown = false;
    rerender();

    progress = new Map([['sad', { ...halfWay('sad'), isFinished: true }]]);
    isProgressKnown = true;
    rerender();

    await waitFor(() => {
      expect(answers.length).toBeGreaterThan(0);
    });

    expect(result.current.isReading).toBe(true);

    act(() => {
      for (const answer of answers) {
        answer({ items: [sad], total: 1 });
      }
    });

    await waitFor(() => {
      expect(result.current.rails.map((rail) => rail.id)).toEqual([
        'picked',
        'genre:Drama',
        'genre:Comedy',
      ]);
    });
  });

  it('never takes the rows away once drawn, while a row that has become worth showing is read', async () => {
    const watching = film('watching', ['Drama']);
    const answers: ((value: { items: MediaSummary[]; total: number }) => void)[] = [];

    facetsMock.mockResolvedValue({ genres: ['Drama'], decades: [], maxRating: 10 });
    aLibrary({ recent: films('new', 5, 'Drama'), byGenre: { Drama: films('drama', 5, 'Drama') } });

    let progress = new Map<string, WatchProgress>();
    const { result, rerender } = renderHook(
      () => useHomeRows(VIEWER, [LIBRARY], progress, true, true),
      { wrapper: inACache },
    );

    await waitFor(() => {
      expect(firstTime(result.current.rails)).toEqual(['recent', 'genre:Drama']);
    });

    itemsMock.mockImplementation(
      () =>
        new Promise((resolve) => {
          answers.push(resolve);
        }),
    );

    progress = new Map([['watching', halfWay('watching')]]);
    rerender();

    expect(result.current.isReading).toBe(false);
    expect(firstTime(result.current.rails)).toEqual(['recent', 'genre:Drama']);

    act(() => {
      for (const answer of answers) {
        answer({ items: [watching], total: 1 });
      }
    });

    await waitFor(() => {
      expect(result.current.rails.map((rail) => rail.id)).toContain('resume');
    });
  });

  it('keeps every row showing what it showed while the rows of fewer libraries are read, from the first draw on', async () => {
    const OTHER = '3f2504e0-4f89-41d3-9a0c-0305e82c3302';

    facetsMock.mockResolvedValue({ genres: ['Comedy', 'Drama'], decades: [], maxRating: 10 });
    aLibrary({
      recent: films('new', 5, 'Comedy'),
      byGenre: { Comedy: films('comedy', 5), Drama: films('drama', 5) },
    });

    let watchable: string[] = [];
    const { result, rerender } = renderHook(
      () => useHomeRows(VIEWER, watchable, new Map(), true, true),
      { wrapper: inACache },
    );

    watchable = [LIBRARY, OTHER];
    rerender();

    await waitFor(() => {
      expect(result.current.rails.map((rail) => rail.id)).toEqual([
        'recent',
        'genre:Comedy',
        'genre:Drama',
      ]);
    });

    itemsMock.mockImplementation(() => new Promise(() => {}));

    watchable = [LIBRARY];
    rerender();

    expect(result.current.isReading).toBe(false);
    expect(result.current.rails.map((rail) => rail.id)).toEqual([
      'recent',
      'genre:Comedy',
      'genre:Drama',
    ]);
  });

  it('hands back the same rows when drawn again with nothing changed, so a page can skip them', async () => {
    const watchable = [LIBRARY];
    const progress = new Map<string, WatchProgress>();

    facetsMock.mockResolvedValue({ genres: ['Comedy'], decades: [], maxRating: 10 });
    aLibrary({ recent: films('new', 5, 'Comedy'), byGenre: { Comedy: films('comedy', 5) } });

    const { result, rerender } = renderHook(
      () => useHomeRows(VIEWER, watchable, progress, true, true),
      { wrapper: inACache },
    );

    await waitFor(() => {
      expect(firstTime(result.current.rails)).toEqual(['recent', 'genre:Comedy']);
      expect(result.current.isReadingMore).toBe(false);
    });

    const before = result.current.rails;

    rerender();

    expect(result.current.rails).toBe(before);
  });

  it('keeps each row it already drew, and its things, when more rows arrive below them', async () => {
    const genres = Array.from({ length: 9 }, (_, at) => `Genre ${at.toString()}`);

    facetsMock.mockResolvedValue({ genres, decades: [], maxRating: 10 });
    aLibrary({
      recent: films('new', 5, 'Genre 0'),
      byGenre: Object.fromEntries(genres.map((genre) => [genre, films(genre, 5, genre)])),
    });

    const { result } = renderHook(() => useHomeRows(VIEWER, [LIBRARY], new Map(), true, true), {
      wrapper: inACache,
    });

    await waitFor(() => {
      expect(firstTime(result.current.rails)).toContain('genre:Genre 5');
    });

    const before = new Map(result.current.rails.map((rail) => [rail.id, rail]));

    act(() => {
      result.current.showMore();
    });

    await waitFor(() => {
      expect(firstTime(result.current.rails)).toContain('genre:Genre 8');
    });

    const recent = result.current.rails.find((rail) => rail.id === 'recent');
    const first = result.current.rails.find((rail) => rail.id === 'genre:Genre 0');

    expect(recent).toBe(before.get('recent'));
    expect(first).toBe(before.get('genre:Genre 0'));
    expect(first?.items).toBe(before.get('genre:Genre 0')?.items);
  });

  it('asks the genres somebody leans towards for first', async () => {
    facetsMock.mockResolvedValue({ genres: ['Comedy', 'Drama'], decades: [], maxRating: 10 });
    favouritesMock.mockResolvedValue(['kept']);
    aLibrary({
      byGenre: { Drama: films('drama', 5, 'Drama'), Comedy: films('comedy', 5, 'Comedy') },
      byId: [film('kept', ['Drama'])],
    });

    const { result } = renderHook(() => useHomeRows(VIEWER, [LIBRARY], new Map(), true, true), {
      wrapper: inACache,
    });

    await waitFor(() => {
      expect(result.current.rails.map((rail) => rail.id)).toEqual([
        'picked',
        'genre:Drama',
        'genre:Comedy',
      ]);
    });
  });

  it('suggests nothing somebody has already watched or kept', async () => {
    facetsMock.mockResolvedValue({ genres: ['Drama'], decades: [], maxRating: 10 });
    favouritesMock.mockResolvedValue(['drama-0']);
    aLibrary({
      byGenre: { Drama: films('drama', 8, 'Drama') },
      byId: [film('drama-0', ['Drama'])],
    });

    const { result } = renderHook(() => useHomeRows(VIEWER, [LIBRARY], new Map(), true, true), {
      wrapper: inACache,
    });

    await waitFor(() => {
      expect(result.current.rails.find((rail) => rail.id === 'picked')).toBeDefined();
    });

    const picked = result.current.rails.find((rail) => rail.id === 'picked');

    expect(picked?.items.map((media) => media.id)).not.toContain('drama-0');
  });

  it('takes what is picked for the profile from the server where it can pick, leaving out what was started since', async () => {
    serverHasMock.mockImplementation((feature) => feature !== 'library.homeShelves');
    facetsMock.mockResolvedValue({ genres: ['Drama'], decades: [], maxRating: 10 });
    aLibrary({ byGenre: { Drama: films('drama', 8, 'Drama') } });
    pickedMock.mockResolvedValue(films('picked', 6, 'Western'));

    const { result } = renderHook(
      () =>
        useHomeRows(VIEWER, [LIBRARY], new Map([['picked-0', halfWay('picked-0')]]), true, true),
      { wrapper: inACache },
    );

    await waitFor(() => {
      expect(
        result.current.rails.find((rail) => rail.id === 'picked')?.items.map((media) => media.id),
      ).toEqual(
        films('picked', 6, 'Western')
          .slice(1)
          .map((media) => media.id),
      );
    });
    expect(pickedMock).toHaveBeenCalled();
  });

  it('keeps every row to a bounded number of things however much there is', async () => {
    aLibrary({ recent: films('new', 30, 'Comedy') });

    const { result } = renderHook(() => useHomeRows(VIEWER, [LIBRARY], new Map(), true, true), {
      wrapper: inACache,
    });

    await waitFor(() => {
      expect(result.current.rails.find((rail) => rail.id === 'recent')?.items).toHaveLength(20);
    });
  });

  it('asks the server for a handful of things per row rather than the whole library', async () => {
    renderHook(() => useHomeRows(VIEWER, [LIBRARY], new Map(), true, true), { wrapper: inACache });

    await waitFor(() => {
      expect(itemsMock).toHaveBeenCalledWith(
        LIBRARY,
        expect.objectContaining({ order: 'newest', limit: 20 }),
      );
    });

    expect(itemsMock).toHaveBeenCalledWith(
      LIBRARY,
      expect.objectContaining({ minRating: 7.5, limit: 20 }),
    );
  });

  it('asks for each programme once in every row that stands a programme as one card', async () => {
    renderHook(() => useHomeRows(VIEWER, [LIBRARY], new Map(), true, true), { wrapper: inACache });

    await waitFor(() => {
      expect(itemsMock).toHaveBeenCalledWith(
        LIBRARY,
        expect.objectContaining({ order: 'newest', showsOnce: true }),
      );
    });

    expect(itemsMock).toHaveBeenCalledWith(
      LIBRARY,
      expect.objectContaining({ minRating: 7.5, showsOnce: true }),
    );
  });

  it('reads the next genres ahead of the reader without drawing them until told', async () => {
    const genres = Array.from({ length: 9 }, (_, at) => `Genre ${at.toString()}`);

    facetsMock.mockResolvedValue({ genres, decades: [], maxRating: 10 });

    renderHook(() => useHomeRows(VIEWER, [LIBRARY], new Map(), true, true), {
      wrapper: inACache,
    });

    await waitFor(() => {
      expect(itemsMock).toHaveBeenCalledWith(
        LIBRARY,
        expect.objectContaining({ genre: 'Genre 6' }),
      );
    });
  });

  it('draws a handful of genres first, and the rest a few at a time when told', async () => {
    const genres = Array.from({ length: 9 }, (_, at) => `Genre ${at.toString()}`);

    facetsMock.mockResolvedValue({ genres, decades: [], maxRating: 10 });
    aLibrary({
      byGenre: Object.fromEntries(genres.map((genre) => [genre, films(genre, 5, genre)])),
    });

    const { result } = renderHook(() => useHomeRows(VIEWER, [LIBRARY], new Map(), true, true), {
      wrapper: inACache,
    });

    await waitFor(() => {
      expect(firstTime(result.current.rails)).toContain('genre:Genre 5');
    });

    expect(firstTime(result.current.rails)).not.toContain('genre:Genre 6');
    expect(result.current.hasMore).toBe(true);

    act(() => {
      result.current.showMore();
    });

    await waitFor(() => {
      expect(firstTime(result.current.rails)).toContain('genre:Genre 8');
    });
  });

  it('offers the decades once the genres have run out', async () => {
    facetsMock.mockResolvedValue({ genres: ['Drama'], decades: [2020], maxRating: 10 });
    aLibrary({
      recent: films('new', 5, 'Comedy'),
      byGenre: { Drama: films('drama', 5, 'Drama') },
    });

    const { result } = renderHook(() => useHomeRows(VIEWER, [LIBRARY], new Map(), true, true), {
      wrapper: inACache,
    });

    await waitFor(() => {
      expect(result.current.rails.some((rail) => rail.id === 'genre:Drama')).toBe(true);
    });

    act(() => {
      result.current.showMore();
    });

    await waitFor(() => {
      expect(itemsMock).toHaveBeenCalledWith(
        LIBRARY,
        expect.objectContaining({ yearFrom: 2020, yearTo: 2029 }),
      );
    });
  });

  it('adds rows each time more is asked for, even where every further row would repeat what is shown', async () => {
    const genres = Array.from({ length: 20 }, (_, at) => `Genre ${at.toString()}`);
    const everything = films('shared', 5, 'Drama');

    facetsMock.mockResolvedValue({ genres, decades: [], maxRating: 10 });
    aLibrary({ byGenre: Object.fromEntries(genres.map((genre) => [genre, everything])) });

    const { result } = renderHook(() => useHomeRows(VIEWER, [LIBRARY], new Map(), true, true), {
      wrapper: inACache,
    });

    await waitFor(() => {
      expect(result.current.rails.some((rail) => rail.id === 'genre:Genre 0')).toBe(true);
    });

    const before = result.current.rails.length;

    act(() => {
      result.current.showMore();
    });

    await waitFor(() => {
      expect(result.current.rails.length).toBeGreaterThan(before);
    });

    const after = result.current.rails.length;

    act(() => {
      result.current.showMore();
    });

    await waitFor(() => {
      expect(result.current.rails.length).toBeGreaterThan(after);
    });
  });

  it('goes on offering rows after the decades, so the page never simply stops', async () => {
    facetsMock.mockResolvedValue({ genres: ['Drama'], decades: [], maxRating: 10 });
    aLibrary({ byGenre: { Drama: films('drama', 5, 'Drama') } });

    const { result } = renderHook(() => useHomeRows(VIEWER, [LIBRARY], new Map(), true, true), {
      wrapper: inACache,
    });

    await waitFor(() => {
      expect(result.current.rails.some((rail) => rail.id === 'genre:Drama')).toBe(true);
    });

    expect(result.current.hasMore).toBe(true);

    act(() => {
      result.current.showMore();
    });

    await waitFor(() => {
      expect(itemsMock).toHaveBeenCalledWith(
        LIBRARY,
        expect.objectContaining({ genre: 'Drama', order: 'newest' }),
      );
    });
  });

  it('offers no row twice before every row has been shown', async () => {
    facetsMock.mockResolvedValue({ genres: ['Drama'], decades: [], maxRating: 10 });
    aLibrary({ byGenre: { Drama: films('drama', 5, 'Drama') } });

    const { result } = renderHook(() => useHomeRows(VIEWER, [LIBRARY], new Map(), true, true), {
      wrapper: inACache,
    });

    await waitFor(() => {
      expect(result.current.rails.some((rail) => rail.id === 'genre:Drama')).toBe(true);
    });

    for (let asked = 0; asked < 6; asked += 1) {
      act(() => {
        result.current.showMore();
      });
    }

    await waitFor(() => {
      expect(result.current.isReadingMore).toBe(false);
    });

    const shown = result.current.rails.filter((rail) => !rail.id.startsWith('again:'));
    const titles = shown.map((rail) => rail.title);
    const ids = result.current.rails.map((rail) => rail.id);

    expect(new Set(titles).size).toBe(titles.length);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('comes round to the rows again once every row there is has been shown', async () => {
    facetsMock.mockResolvedValue({ genres: ['Drama'], decades: [], maxRating: 10 });
    aLibrary({ byGenre: { Drama: films('drama', 5, 'Drama') } });

    const { result } = renderHook(() => useHomeRows(VIEWER, [LIBRARY], new Map(), true, true), {
      wrapper: inACache,
    });

    await waitFor(() => {
      expect(result.current.rails.some((rail) => rail.id === 'genre:Drama')).toBe(true);
    });

    for (let asked = 0; asked < 6; asked += 1) {
      act(() => {
        result.current.showMore();
      });
    }

    await waitFor(() => {
      expect(result.current.rails.some((rail) => rail.id.startsWith('again:'))).toBe(true);
    });

    const drama = result.current.rails.find((rail) => rail.id === 'genre:Drama');
    const again = result.current.rails.find((rail) => rail.id.startsWith('again:'));

    expect(again?.title).toBe(drama?.title);
    expect(result.current.hasMore).toBe(true);
  });

  it('asks for nothing more where no row was worth showing in the first place', async () => {
    facetsMock.mockResolvedValue({ genres: ['Drama'], decades: [], maxRating: 10 });
    aLibrary({ byGenre: { Drama: films('drama', 2, 'Drama') } });

    const { result } = renderHook(() => useHomeRows(VIEWER, [LIBRARY], new Map(), true, true), {
      wrapper: inACache,
    });

    await waitFor(() => {
      expect(result.current.isReading).toBe(false);
    });

    expect(result.current.hasMore).toBe(false);
  });

  it('says it is still reading until the first rows have arrived', async () => {
    const { result } = renderHook(() => useHomeRows(VIEWER, [LIBRARY], new Map(), true, true), {
      wrapper: inACache,
    });

    expect(result.current.isReading).toBe(true);

    await waitFor(() => {
      expect(result.current.isReading).toBe(false);
    });
  });

  it('waits for what somebody has watched before choosing what to offer them', () => {
    const { result } = renderHook(() => useHomeRows(VIEWER, [LIBRARY], new Map(), true, false), {
      wrapper: inACache,
    });

    expect(result.current.isReading).toBe(true);
    expect(itemsMock).not.toHaveBeenCalledWith(LIBRARY, expect.objectContaining({ ids: [] }));
  });

  describe('where the server serves the shelves itself', () => {
    const shelf = (genre: string, items: MediaSummary[]) => ({
      id: `genre:${genre}`,
      kind: 'genre' as const,
      genre,
      order: null,
      decade: null,
      page: 0,
      items,
    });

    beforeEach(() => {
      serverHasMock.mockReturnValue(true);
      facetsMock.mockResolvedValue({ genres: ['Drama'], decades: [], maxRating: 10 });
      aLibrary({ recent: films('new', 5, 'Comedy') });
    });

    it('draws the shelves the server sends after the rows above them, without asking genre by genre', async () => {
      shelvesMock.mockResolvedValue({
        shelves: [
          shelf('Drama', films('drama', 5, 'Drama')),
          shelf('Crime', films('crime', 5, 'Crime')),
        ],
        cursor: null,
      });

      const { result } = renderHook(() => useHomeRows(VIEWER, [LIBRARY], new Map(), true, true), {
        wrapper: inACache,
      });

      await waitFor(() => {
        expect(result.current.rails.map((rail) => rail.id)).toEqual([
          'recent',
          'genre:Drama',
          'genre:Crime',
        ]);
      });

      expect(result.current.rails.at(-1)?.title).toBe('Crime');
      expect(result.current.hasMore).toBe(false);
      expect(itemsMock).not.toHaveBeenCalledWith(
        LIBRARY,
        expect.objectContaining({ genre: 'Drama' }),
      );
    });

    it('reads the next page from where the last left off when more is asked for', async () => {
      shelvesMock
        .mockResolvedValueOnce({
          shelves: [shelf('Drama', films('drama', 5, 'Drama'))],
          cursor: 'next',
        })
        .mockResolvedValueOnce({
          shelves: [shelf('Crime', films('crime', 5, 'Crime'))],
          cursor: null,
        });

      const { result } = renderHook(() => useHomeRows(VIEWER, [LIBRARY], new Map(), true, true), {
        wrapper: inACache,
      });

      await waitFor(() => {
        expect(result.current.rails.some((rail) => rail.id === 'genre:Drama')).toBe(true);
      });

      expect(result.current.hasMore).toBe(true);

      act(() => {
        result.current.showMore();
      });

      await waitFor(() => {
        expect(result.current.rails.some((rail) => rail.id === 'genre:Crime')).toBe(true);
      });

      expect(shelvesMock).toHaveBeenLastCalledWith(expect.objectContaining({ cursor: 'next' }));
      expect(result.current.hasMore).toBe(false);
    });
  });
});
