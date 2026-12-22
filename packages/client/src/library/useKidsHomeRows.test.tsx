import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { aMediaSummary } from '@ValenceClient/testing/aMediaSummary';
import { useKidsHomeRows } from './useKidsHomeRows';
import type { ReactNode } from 'react';
import type { MediaSummary } from '@ValenceContracts/schemas/Library';
import type { WatchProgress } from '@ValenceContracts/schemas/WatchProgress';

const { acrossMock, showMock, collectionsMock, collectionMock, upNextMock, pluginRowsMock } =
  vi.hoisted(() => ({
    acrossMock:
      vi.fn<
        (
          libraryIds: readonly string[],
          options: { kind?: 'films' | 'shows'; ids?: string[] },
          isCounted?: boolean,
        ) => Promise<{ items: MediaSummary[]; total: number }>
      >(),
    showMock: vi.fn(),
    collectionsMock: vi.fn(),
    collectionMock: vi.fn(),
    upNextMock: vi.fn(),
    pluginRowsMock: vi.fn(),
  }));

vi.mock('@ValenceClient/about/useServerHas', () => ({
  useServerHas: (feature: string) =>
    feature === 'library.upNext' || feature === 'profiles.childPlugins',
}));
vi.mock('@ValenceClient/library/fetchLibrary', () => ({
  fetchItemsAcross: acrossMock,
  fetchLibraryItems: vi.fn(),
  fetchLibraries: vi.fn(),
  fetchMediaDetail: vi.fn(),
}));
vi.mock('@ValenceClient/library/fetchShows', () => ({
  fetchShow: showMock,
  fetchShows: vi.fn(),
  fetchComingUp: vi.fn(),
}));
vi.mock('@ValenceClient/collections/fetchCollections', () => ({
  fetchCollections: collectionsMock,
  fetchCollection: collectionMock,
}));
vi.mock('@ValenceClient/library/fetchUpNext', () => ({ fetchUpNext: upNextMock }));
vi.mock('@ValenceClient/plugins/fetchPluginHomeRows', () => ({
  fetchPluginHomeRows: pluginRowsMock,
}));

const VIEWER = 'kid-1';

const LIBRARY = '3f2504e0-4f89-41d3-9a0c-0305e82c3301';

const film = (id: string): MediaSummary => aMediaSummary({ id, title: id, libraryId: LIBRARY });

const films = (prefix: string, count: number): MediaSummary[] =>
  Array.from({ length: count }, (_, at) => film(`${prefix}-${at.toString()}`));

const shows = (prefix: string, count: number): MediaSummary[] =>
  Array.from({ length: count }, (_, at) =>
    aMediaSummary({
      id: `${prefix}-${at.toString()}-1`,
      title: `${prefix} ${at.toString()}`,
      libraryId: LIBRARY,
      seriesId: `${prefix}-${at.toString()}`,
      seriesTitle: `${prefix} ${at.toString()}`,
      seasonNumber: 1,
      episodeNumber: 1,
    }),
  );

const episode = (at: number): MediaSummary =>
  aMediaSummary({
    id: `bluey-${at.toString()}`,
    title: `Episode ${at.toString()}`,
    libraryId: LIBRARY,
    seriesId: 'bluey',
    seriesTitle: 'Bluey',
    seasonNumber: 1,
    episodeNumber: at,
  });

const watchedTo = (mediaId: string, positionSeconds: number): WatchProgress => ({
  mediaId,
  positionSeconds,
  durationSeconds: 1200,
  isFinished: false,
  updatedAt: '2026-09-01T00:00:00.000Z',
});

const inACache = ({ children }: { children: ReactNode }) => <CacheScope>{children}</CacheScope>;

const EPISODES = [1, 2, 3, 4, 5].map(episode);

const HALF_WATCHED = films('half', 1);

beforeEach(() => {
  acrossMock.mockReset();
  acrossMock.mockImplementation((_libraryIds, options) => {
    const items =
      options.ids !== undefined
        ? [...EPISODES, ...HALF_WATCHED].filter((media) => options.ids?.includes(media.id))
        : options.kind === 'shows'
          ? shows('show', 5)
          : options.kind === 'films'
            ? films('best', 4)
            : [];

    return Promise.resolve({ items, total: items.length });
  });
  showMock.mockReset();
  showMock.mockResolvedValue({
    id: 'bluey',
    libraryId: LIBRARY,
    title: 'Bluey',
    seasonCount: 1,
    episodeCount: 5,
    latestAddedAt: '2026-01-01T00:00:00.000Z',
    coverMediaId: 'bluey-1',
    seriesId: 'bluey',
    seasons: [{ seasonNumber: 1, episodes: EPISODES }],
  });
  collectionsMock.mockReset();
  collectionsMock.mockResolvedValue([
    { id: 'dinos', name: 'Dinosaurs', entryCount: 4 },
    { id: 'tiny', name: 'Tiny', entryCount: 1 },
  ]);
  collectionMock.mockReset();
  collectionMock.mockResolvedValue({
    collection: { id: 'dinos', name: 'Dinosaurs' },
    entries: films('dino', 4).map((media) => ({ kind: 'film', media })),
  });
  upNextMock.mockReset();
  upNextMock.mockResolvedValue([]);
  pluginRowsMock.mockReset();
  pluginRowsMock.mockResolvedValue({ rows: [] });
});

describe('useKidsHomeRows', () => {
  it('puts together their programmes, carrying on, favourite programmes, collections, then the best shows and films', async () => {
    const progress = new Map([
      [HALF_WATCHED[0]?.id ?? '', watchedTo(HALF_WATCHED[0]?.id ?? '', 600)],
      ['bluey-2', watchedTo('bluey-2', 1200)],
    ]);
    const { result } = renderHook(() => useKidsHomeRows(VIEWER, [LIBRARY], progress, true, true), {
      wrapper: inACache,
    });

    await waitFor(() => {
      expect(result.current.rails.map((rail) => rail.id)).toEqual([
        'your-shows',
        'resume',
        'show:bluey',
        'collection:dinos',
        'kids-shows',
        'kids-films',
      ]);
    });

    expect(result.current.isReading).toBe(false);
    expect(result.current.rails[2]?.title).toBe('Bluey');
    expect(result.current.rails[0]?.isRound).toBe(true);
    expect(collectionMock).toHaveBeenCalledTimes(1);
  });

  it('never has more to ask for', async () => {
    const { result } = renderHook(() => useKidsHomeRows(VIEWER, [LIBRARY], new Map(), true, true), {
      wrapper: inACache,
    });

    await waitFor(() => {
      expect(result.current.isReading).toBe(false);
    });

    act(() => {
      result.current.showMore();
    });

    expect(result.current.hasMore).toBe(false);
    expect(result.current.isReadingMore).toBe(false);
  });

  it('asks for nothing until it knows whose page it is', () => {
    const { result } = renderHook(() => useKidsHomeRows(null, [LIBRARY], new Map(), true, true), {
      wrapper: inACache,
    });

    expect(result.current.isReading).toBe(false);
    expect(result.current.rails).toEqual([]);
    expect(acrossMock).not.toHaveBeenCalled();
    expect(collectionsMock).not.toHaveBeenCalled();
  });

  it('asks for nothing while somebody searches', () => {
    renderHook(() => useKidsHomeRows(VIEWER, [LIBRARY], new Map(), false, true), {
      wrapper: inACache,
    });

    expect(acrossMock).not.toHaveBeenCalled();
    expect(collectionsMock).not.toHaveBeenCalled();
  });

  it('asks for the best-rated shows, each once, and the best-rated films, for the front page', async () => {
    const { result } = renderHook(() => useKidsHomeRows(VIEWER, [LIBRARY], new Map(), true, true), {
      wrapper: inACache,
    });

    await waitFor(() => {
      expect(result.current.isReading).toBe(false);
    });

    expect(acrossMock).toHaveBeenCalledWith(
      [LIBRARY],
      expect.objectContaining({ kind: 'shows', order: 'rated', showsOnce: true, forHome: true }),
      false,
    );
    expect(acrossMock).toHaveBeenCalledWith(
      [LIBRARY],
      expect.objectContaining({ kind: 'films', order: 'rated', forHome: true }),
      false,
    );
  });

  it('draws no row of shows or films where too few are there', async () => {
    acrossMock.mockImplementation((_libraryIds, options) => {
      const items =
        options.kind === 'shows'
          ? shows('show', 3)
          : options.kind === 'films'
            ? films('best', 3)
            : [];

      return Promise.resolve({ items, total: items.length });
    });

    const { result } = renderHook(() => useKidsHomeRows(VIEWER, [LIBRARY], new Map(), true, true), {
      wrapper: inACache,
    });

    await waitFor(() => {
      expect(result.current.isReading).toBe(false);
    });

    expect(result.current.rails.map((rail) => rail.id)).toEqual(['collection:dinos']);
  });

  it('ends with the rows of the plugins that may serve them', async () => {
    pluginRowsMock.mockResolvedValue({
      rows: [
        {
          pluginId: 'gentle',
          pluginName: 'Gentle picks',
          rowId: 'calm',
          title: 'Calm',
          items: films('calm', 1),
        },
      ],
    });

    const { result } = renderHook(() => useKidsHomeRows(VIEWER, [LIBRARY], new Map(), true, true), {
      wrapper: inACache,
    });

    await waitFor(() => {
      expect(result.current.rails.at(-1)?.id).toBe('plugin:gentle:calm');
    });
  });
});
