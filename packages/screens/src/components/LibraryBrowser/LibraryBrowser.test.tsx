import type { WatchProgress } from '@ValenceContracts/schemas/WatchProgress';
import { act, screen, waitFor, within } from '@testing-library/react';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { shellContext } from '@ValenceClient/shell/shellContext';
import { aShell } from '@ValenceClient/testing/aShell';
import { useQueryClient } from '@tanstack/react-query';
import { libraryQueries } from '@ValenceClient/query/libraryQueries';
import { viewingQueries } from '@ValenceClient/query/viewingQueries';
import { LibraryBrowser } from './LibraryBrowser';
import { useEffect } from 'react';
import type { ReactElement } from 'react';
import type { Library, MediaSummary } from '@ValenceContracts/schemas/Library';
import type { Collection } from '@ValenceContracts/schemas/Collection';
import type { ShowDetail } from '@ValenceContracts/schemas/Show';

const RECENTLY = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

const fetchLibrariesMock = vi.hoisted(() => vi.fn());
const fetchItemsMock = vi.hoisted(() =>
  vi.fn<
    (libraryId: string, options: object) => Promise<{ items: MediaSummary[]; total: number }>
  >(),
);
const fetchDetailMock = vi.hoisted(() =>
  vi.fn<(mediaId: string) => Promise<null>>(() => Promise.resolve(null)),
);
const fetchFacetsMock = vi.hoisted(() => vi.fn());
const isWatchingKidsMock = vi.hoisted(() => vi.fn(() => false));
const fetchWatchProgressMock = vi.hoisted(() => vi.fn(() => Promise.resolve<WatchProgress[]>([])));

vi.mock('@ValenceClient/playback/watchProgress', async () => ({
  ...(await vi.importActual<object>('@ValenceClient/playback/watchProgress')),
  fetchWatchProgress: fetchWatchProgressMock,
}));

vi.mock('@ValenceClient/profiles/useIsWatchingKids', () => ({
  useIsWatchingKids: () => isWatchingKidsMock(),
}));

vi.mock('@ValenceClient/books/fetchBooks', () => ({
  fetchBooks: vi.fn(() => Promise.resolve([])),
  bookCoverUrl: (bookId: string) => `/api/books/${bookId}/cover`,
}));

vi.mock('@ValenceClient/library/fetchLibrary', async () => {
  const { askedOfEachLibrary } = await import('@ValenceClient/testing/askedOfEachLibrary');

  return {
    fetchLibraries: fetchLibrariesMock,
    fetchLibraryItems: fetchItemsMock,
    fetchItemsAcross: askedOfEachLibrary(fetchItemsMock),
    fetchMediaDetail: fetchDetailMock,
  };
});

vi.mock('@ValenceClient/library/fetchFacets', () => ({ fetchFacets: fetchFacetsMock }));

const fetchShowMock = vi.hoisted(() => vi.fn<() => Promise<ShowDetail | null>>());
const fetchComingUpMock = vi.hoisted(() => vi.fn(() => Promise.resolve([])));

vi.mock('@ValenceClient/library/fetchShows', () => ({
  fetchShow: fetchShowMock,
  fetchShows: vi.fn(() => Promise.resolve([])),
  fetchComingUp: fetchComingUpMock,
}));

const fetchCollectionsMock = vi.hoisted(() =>
  vi.fn<() => Promise<Collection[]>>(() => Promise.resolve([])),
);

vi.mock('@ValenceClient/collections/fetchCollections', () => ({
  fetchCollections: fetchCollectionsMock,
  fetchCollection: vi.fn(),
  collectionArtworkUrl: vi.fn(() => null),
}));

const films: Library = {
  id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
  name: 'Films',
  kind: 'movies',
  path: '/media/films',
  itemCount: 2,
  lastScannedAt: null,
  defaultAudioLanguage: null,
  filesAtOnce: null,
  takesRequests: true,
  requestProfileId: null,
  requestPath: null,
  keepsShowsTogether: true,
  higherProfileAsks: 'ask',
  coverShape: 'square',
};

const shows: Library = {
  ...films,
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Shows',
  kind: 'shows',
};

const manga: Library = {
  ...films,
  id: '22222222-2222-4222-8222-222222222222',
  name: 'Manga',
  kind: 'books',
};

const shell = aShell();

/**
 * Stands a page inside the shell every page is drawn in, which the rows read who is watching from.
 */
const inShell = (ui: ReactElement) => (
  <shellContext.Provider value={shell}>{ui}</shellContext.Provider>
);

/**
 * Draws a page inside the shell, at an address.
 */
const draw = (ui: ReactElement) => renderInAnAddress(inShell(ui));

/**
 * The card for an item, in the row that is being asked about.
 */
const cardIn = (rail: string, title: string) => {
  const [first] = screen.getAllByRole('region', { name: rail });

  if (first === undefined) {
    throw new Error(`There is no row called ${rail}.`);
  }

  return within(first).getByRole('button', { name: new RegExp(title) });
};

const arrival: MediaSummary = {
  id: '9c858901-8a57-4791-81fe-4c455b099bc9',
  libraryId: films.id,
  title: 'Arrival',
  year: 2016,
  durationSeconds: 6960,
  width: 3840,
  height: 2160,
  videoCodec: 'hevc',
  videoRange: 'HDR10',
  addedAt: RECENTLY,
  hasPoster: false,
  hasBackdrop: false,
  hasLogo: false,
  seriesId: null,
};

/**
 * Some films with nothing else in common, enough to fill a row.
 */
const several = (prefix: string, count: number): MediaSummary[] =>
  Array.from({ length: count }, (_, at) => ({
    ...arrival,
    id: `${prefix}-${at.toString()}`,
    title: `${prefix} ${at.toString()}`,
  }));

const midSeries: MediaSummary = {
  ...arrival,
  id: 'ted-s3e4',
  libraryId: shows.id,
  title: 'The Fourth One',
  seriesId: 'ted',
  seriesTitle: 'Ted',
  seasonNumber: 3,
  episodeNumber: 4,
};

const firstEpisode: MediaSummary = {
  ...midSeries,
  id: 'ted-s1e1',
  title: 'Pilot',
  seasonNumber: 1,
  episodeNumber: 1,
};

const ted: ShowDetail = {
  id: 'ted',
  libraryId: shows.id,
  title: 'Ted',
  seasonCount: 3,
  episodeCount: 2,
  latestAddedAt: RECENTLY,
  coverMediaId: arrival.id,
  seriesId: null,
  overview: 'A bear who came to life.',
  seasons: [
    { seasonNumber: 1, episodes: [firstEpisode] },
    { seasonNumber: 3, episodes: [midSeries] },
  ],
};

beforeEach(() => {
  fetchShowMock.mockReset();
  fetchShowMock.mockResolvedValue(ted);
  fetchLibrariesMock.mockReset();
  fetchItemsMock.mockReset();
  fetchFacetsMock.mockReset();
  isWatchingKidsMock.mockReset();
  isWatchingKidsMock.mockReturnValue(false);

  fetchLibrariesMock.mockResolvedValue([films]);
  fetchItemsMock.mockResolvedValue({ items: [arrival], total: 1 });
  fetchFacetsMock.mockResolvedValue({ genres: [], decades: [], maxRating: 10 });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('LibraryBrowser', () => {
  it('shows a spinner while loading', () => {
    fetchLibrariesMock.mockReturnValue(new Promise(() => undefined));
    draw(<LibraryBrowser onPlay={vi.fn()} />);

    expect(screen.getByRole('status', { name: 'Loading your library' })).toBeInTheDocument();
  });

  it('opens on what was added most recently, even where there is only one thing', async () => {
    draw(<LibraryBrowser onPlay={vi.fn()} />);

    await screen.findByRole('region', { name: 'Recently added' });

    expect(cardIn('Recently added', 'Arrival')).toBeInTheDocument();
  });

  it('flags only the few titles that arrived most recently, not a whole new library', async () => {
    fetchItemsMock.mockResolvedValue({ items: several('New', 10), total: 10 });
    draw(<LibraryBrowser onPlay={vi.fn()} />);

    const rail = await screen.findByRole('region', { name: 'Recently added' });

    await waitFor(() => {
      expect(within(rail).getAllByRole('button', { name: /, New$/ }).length).toBeGreaterThan(0);
    });
    expect(within(rail).getAllByRole('button', { name: /, New$/ }).length).toBeLessThanOrEqual(6);
  });

  it('flags nothing that arrived weeks ago', async () => {
    fetchItemsMock.mockResolvedValue({
      items: [
        { ...arrival, addedAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString() },
      ],
      total: 1,
    });
    draw(<LibraryBrowser onPlay={vi.fn()} />);

    const rail = await screen.findByRole('region', { name: 'Recently added' });

    expect(within(rail).getByRole('button', { name: 'Arrival' })).toBeInTheDocument();
    expect(within(rail).queryByRole('button', { name: /, New$/ })).not.toBeInTheDocument();
  });

  it('leaves the collections to the films and shows pages', async () => {
    fetchCollectionsMock.mockResolvedValueOnce([
      {
        id: '00000000-0000-4000-8000-00000000c011',
        name: 'Saga',
        description: null,
        isOrdered: true,
        hasOwnArtwork: false,
        isSmart: false,
        holds: ['film', 'series'],
        rules: null,
        owner: null,
        isMine: false,
        isShared: false,
        entryCount: 3,
        coverMediaIds: [],
        updatedAt: RECENTLY,
      },
    ]);
    draw(<LibraryBrowser onPlay={vi.fn()} />);

    await screen.findByRole('region', { name: 'Recently added' });

    expect(screen.queryByRole('region', { name: 'Collections' })).not.toBeInTheDocument();
  });

  it('does not count the library at somebody, since nobody asked', async () => {
    draw(<LibraryBrowser onPlay={vi.fn()} />);

    await screen.findByRole('region', { name: 'Recently added' });

    expect(screen.queryByText(/\d+ items?$/)).not.toBeInTheDocument();
  });

  it('plays the item that was chosen', async () => {
    const onPlay = vi.fn();
    const actor = userEvent.setup();
    draw(<LibraryBrowser onPlay={onPlay} />);

    await screen.findByRole('region', { name: 'Recently added' });
    await actor.click(cardIn('Recently added', 'Arrival'));

    expect(onPlay).toHaveBeenCalledWith(expect.objectContaining({ id: arrival.id }));
  });

  it('opens a programme from its card, not the episode that happened to stand for it', async () => {
    fetchLibrariesMock.mockResolvedValue([shows]);
    fetchItemsMock.mockResolvedValue({ items: [midSeries], total: 1 });

    const onPlay = vi.fn();
    const onOpenShow = vi.fn();
    const actor = userEvent.setup();

    draw(<LibraryBrowser onPlay={onPlay} onOpenShow={onOpenShow} />);

    await screen.findByRole('region', { name: 'Recently added' });
    await actor.click(cardIn('Recently added', 'Ted'));

    expect(onOpenShow).toHaveBeenCalledWith(expect.objectContaining({ seriesId: 'ted' }));
    expect(onPlay).not.toHaveBeenCalled();
  });

  it('asks each row for a few things rather than for the whole library', async () => {
    draw(<LibraryBrowser onPlay={vi.fn()} />);

    await screen.findByRole('region', { name: 'Recently added' });

    expect(fetchItemsMock).toHaveBeenCalledWith(
      films.id,
      expect.objectContaining({ order: 'newest', limit: 20 }),
    );
    expect(fetchItemsMock).not.toHaveBeenCalledWith(
      films.id,
      expect.objectContaining({ limit: 60 }),
    );
  });

  it('asks the server to search rather than filtering the page it holds', async () => {
    const { rerender } = draw(<LibraryBrowser onPlay={vi.fn()} />);

    await screen.findByRole('region', { name: 'Recently added' });

    rerender(inShell(<LibraryBrowser search="dune" onPlay={vi.fn()} />));

    await waitFor(() => {
      expect(fetchItemsMock).toHaveBeenCalledWith(
        films.id,
        expect.objectContaining({ search: 'dune', limit: 60 }),
      );
    });
  });

  it('does not send a request for every keystroke', async () => {
    const { rerender } = draw(<LibraryBrowser onPlay={vi.fn()} />);

    await screen.findByRole('region', { name: 'Recently added' });
    fetchItemsMock.mockClear();

    for (const partial of ['d', 'du', 'dun', 'dune']) {
      rerender(inShell(<LibraryBrowser search={partial} onPlay={vi.fn()} />));
    }

    await waitFor(() => {
      expect(fetchItemsMock).toHaveBeenCalled();
    });

    expect(fetchItemsMock.mock.calls.length).toBeLessThan(4);
  });

  it('says when a search matches nothing', async () => {
    const { rerender } = draw(<LibraryBrowser onPlay={vi.fn()} />);

    await screen.findByRole('region', { name: 'Recently added' });
    fetchItemsMock.mockResolvedValue({ items: [], total: 0 });

    rerender(inShell(<LibraryBrowser search="zzz" onPlay={vi.fn()} />));

    expect(await screen.findByText(/Nothing matches/)).toBeInTheDocument();
  });

  it('opens the programme when the heading naming it is pressed in what a search found', async () => {
    const onOpenShow = vi.fn();
    const user = userEvent.setup();
    const first: MediaSummary = {
      ...arrival,
      id: '00000000-0000-4000-8000-000000000001',
      title: 'Hello, World',
      seriesTitle: 'A Sign of Affection',
      seasonNumber: 1,
      episodeNumber: 1,
    };

    fetchItemsMock.mockImplementation((_libraryId: string, options: { search?: string }) =>
      Promise.resolve(
        options.search === 'sign'
          ? {
              items: [
                first,
                {
                  ...first,
                  id: '00000000-0000-4000-8000-000000000002',
                  title: 'A Step Forward',
                  episodeNumber: 2,
                },
              ],
              total: 2,
            }
          : { items: [arrival], total: 1 },
      ),
    );

    const { rerender } = draw(<LibraryBrowser onOpenShow={onOpenShow} onPlay={vi.fn()} />);

    await screen.findByRole('region', { name: 'Recently added' });

    rerender(inShell(<LibraryBrowser search="sign" onOpenShow={onOpenShow} onPlay={vi.fn()} />));

    await user.click(await screen.findByRole('button', { name: 'A Sign of Affection' }));

    expect(onOpenShow).toHaveBeenCalledWith(
      expect.objectContaining({ seriesTitle: 'A Sign of Affection' }),
    );
  });

  it('draws every library holding something to watch at once, with no switch between them', async () => {
    fetchLibrariesMock.mockResolvedValue([films, shows]);
    draw(<LibraryBrowser onPlay={vi.fn()} />);

    await screen.findByRole('region', { name: 'Recently added' });

    expect(fetchItemsMock).toHaveBeenCalledWith(
      films.id,
      expect.objectContaining({ order: 'newest' }),
    );
    expect(fetchItemsMock).toHaveBeenCalledWith(
      shows.id,
      expect.objectContaining({ order: 'newest' }),
    );
    expect(screen.queryByRole('button', { name: 'Shows' })).not.toBeInTheDocument();
  });

  it('leaves books to their own section, since nothing in one can be played', async () => {
    fetchLibrariesMock.mockResolvedValue([films, manga]);
    draw(<LibraryBrowser onPlay={vi.fn()} />);

    await screen.findByRole('region', { name: 'Recently added' });

    expect(fetchItemsMock).not.toHaveBeenCalledWith(manga.id, expect.anything());
  });

  it('gives each genre a row of its own', async () => {
    fetchFacetsMock.mockResolvedValue({ genres: ['Drama'], decades: [], maxRating: 10 });
    fetchItemsMock.mockImplementation((_libraryId: string, options: { genre?: string }) =>
      Promise.resolve(
        options.genre === 'Drama'
          ? { items: several('Drama', 5), total: 5 }
          : { items: [arrival], total: 1 },
      ),
    );

    draw(<LibraryBrowser onPlay={vi.fn()} />);

    expect(await screen.findAllByRole('region', { name: 'Drama' })).not.toHaveLength(0);
    expect(cardIn('Drama', 'Drama 0')).toBeInTheDocument();
  });

  it('leaves out a genre with too little in it to be worth a row', async () => {
    fetchFacetsMock.mockResolvedValue({ genres: ['Drama', 'Horror'], decades: [], maxRating: 10 });
    fetchItemsMock.mockImplementation((_libraryId: string, options: { genre?: string }) =>
      Promise.resolve(
        options.genre === 'Drama'
          ? { items: several('Drama', 5), total: 5 }
          : { items: [arrival], total: 1 },
      ),
    );

    draw(<LibraryBrowser onPlay={vi.fn()} />);

    await screen.findByRole('region', { name: 'Drama' });

    expect(screen.queryByRole('region', { name: 'Horror' })).not.toBeInTheDocument();
  });

  it('asks for more genres as somebody scrolls towards the end of the page', async () => {
    const genres = Array.from({ length: 8 }, (_, at) => `Genre ${at.toString()}`);

    class AlwaysInView {
      constructor(private readonly told: IntersectionObserverCallback) {}

      observe(target: Element): void {
        this.told(
          [
            {
              isIntersecting: true,
              intersectionRatio: 1,
              target,
              time: 0,
              boundingClientRect: target.getBoundingClientRect(),
              intersectionRect: target.getBoundingClientRect(),
              rootBounds: null,
            },
          ],
          new IntersectionObserver(() => undefined),
        );
      }

      unobserve(): void {
        return undefined;
      }

      disconnect(): void {
        return undefined;
      }
    }

    vi.stubGlobal('IntersectionObserver', AlwaysInView);
    fetchFacetsMock.mockResolvedValue({ genres, decades: [], maxRating: 10 });

    draw(<LibraryBrowser onPlay={vi.fn()} />);

    await screen.findByRole('region', { name: 'Recently added' });

    await waitFor(() => {
      expect(fetchItemsMock).toHaveBeenCalledWith(
        films.id,
        expect.objectContaining({ genre: 'Genre 7' }),
      );
    });
  });

  it('guides the operator when there are no libraries', async () => {
    fetchLibrariesMock.mockResolvedValue([]);
    draw(<LibraryBrowser onPlay={vi.fn()} />);

    expect(await screen.findByRole('heading', { name: 'No libraries yet' })).toBeInTheDocument();
  });

  it('offers to add one to somebody who can, rather than only describing the task', async () => {
    fetchLibrariesMock.mockResolvedValue([]);

    const add = vi.fn();

    draw(<LibraryBrowser onPlay={vi.fn()} onAddLibrary={add} />);

    await userEvent.click(await screen.findByRole('button', { name: 'Add a library' }));

    expect(add).toHaveBeenCalledTimes(1);
  });

  it('offers it to nobody who could not act on it', async () => {
    fetchLibrariesMock.mockResolvedValue([]);
    draw(<LibraryBrowser onPlay={vi.fn()} />);

    await screen.findByRole('heading', { name: 'No libraries yet' });

    expect(screen.queryByRole('button', { name: 'Add a library' })).not.toBeInTheDocument();
  });

  it('tells somebody who cannot add one who can, rather than telling them to', async () => {
    fetchLibrariesMock.mockResolvedValue([]);
    draw(<LibraryBrowser onPlay={vi.fn()} />);

    await screen.findByRole('heading', { name: 'No libraries yet' });

    expect(screen.getByText('Ask the server admin to add one.')).toBeInTheDocument();
    expect(screen.queryByText('Add one to get started.')).not.toBeInTheDocument();
  });

  it('points a server with only music at the music, rather than saying nothing was scanned', async () => {
    fetchLibrariesMock.mockResolvedValue([
      { ...films, id: '33333333-3333-4333-8333-333333333333', name: 'Music', kind: 'music' },
    ]);
    draw(<LibraryBrowser onPlay={vi.fn()} />);

    expect(await screen.findByText('Nothing to watch yet')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Go to Music' })).toBeInTheDocument();
    expect(screen.queryByText('Nothing has been scanned yet')).not.toBeInTheDocument();
  });

  it('offers no way to music on a server whose only library is books', async () => {
    fetchLibrariesMock.mockResolvedValue([manga]);
    draw(<LibraryBrowser onPlay={vi.fn()} />);

    expect(await screen.findByText('Nothing to watch yet')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Go to Music' })).not.toBeInTheDocument();
  });

  it('says a server with nothing anywhere has not been scanned yet', async () => {
    fetchItemsMock.mockResolvedValue({ items: [], total: 0 });
    draw(<LibraryBrowser onPlay={vi.fn()} />);

    expect(await screen.findByText('Nothing has been scanned yet')).toBeInTheDocument();
  });

  it('gives an administrator the button that fixes an empty library', async () => {
    fetchItemsMock.mockResolvedValue({ items: [], total: 0 });

    const manage = vi.fn();

    draw(<LibraryBrowser onPlay={vi.fn()} onAddLibrary={manage} />);

    await userEvent.click(await screen.findByRole('button', { name: 'Scan library' }));

    expect(manage).toHaveBeenCalledTimes(1);
  });

  it('reports an unreachable server', async () => {
    fetchLibrariesMock.mockRejectedValue(new Error('offline'));
    draw(<LibraryBrowser onPlay={vi.fn()} />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t load');
  });

  it('never says the page is empty before every library has answered', async () => {
    fetchLibrariesMock.mockResolvedValue([films, shows]);

    const waiting: ((page: { items: MediaSummary[]; total: number }) => void)[] = [];

    fetchItemsMock.mockImplementation((libraryId: string) =>
      libraryId === films.id
        ? Promise.resolve({ items: [], total: 0 })
        : new Promise((resolve) => {
            waiting.push(resolve);
          }),
    );

    draw(<LibraryBrowser onPlay={vi.fn()} />);

    await waitFor(() => {
      expect(waiting.length).toBeGreaterThan(0);
    });

    expect(screen.queryByText('Nothing has been scanned yet')).not.toBeInTheDocument();

    for (const answer of waiting.splice(0)) {
      answer({ items: [arrival], total: 1 });
    }

    await waitFor(() => {
      expect(cardIn('Recently added', 'Arrival')).toBeInTheDocument();
    });
  });

  describe('the hero', () => {
    const heat: MediaSummary = { ...arrival, id: 'heat-1', title: 'Heat', libraryId: shows.id };

    it('opens with a featured item when asked for one', async () => {
      draw(<LibraryBrowser hasHero onPlay={vi.fn()} />);

      expect(await screen.findByRole('region', { name: 'Featured' })).toBeInTheDocument();
    });

    it('is not drawn where somebody came looking for something specific', async () => {
      draw(<LibraryBrowser onPlay={vi.fn()} />);

      await screen.findByRole('region', { name: 'Recently added' });

      expect(screen.queryByRole('region', { name: 'Featured' })).not.toBeInTheDocument();
    });

    it('is not drawn on a server with nothing in any library', async () => {
      fetchItemsMock.mockResolvedValue({ items: [], total: 0 });
      draw(<LibraryBrowser hasHero onPlay={vi.fn()} />);

      await screen.findByText('Nothing has been scanned yet');

      expect(screen.queryByRole('region', { name: 'Featured' })).not.toBeInTheDocument();
    });

    it('draws on every library holding something to watch', async () => {
      fetchLibrariesMock.mockResolvedValue([films, shows]);
      fetchItemsMock.mockImplementation((libraryId: string) =>
        Promise.resolve(
          libraryId === films.id ? { items: [arrival], total: 1 } : { items: [heat], total: 1 },
        ),
      );

      draw(<LibraryBrowser hasHero onPlay={vi.fn()} />);

      await screen.findByRole('region', { name: 'Featured' });

      expect(fetchItemsMock).toHaveBeenCalledWith(
        shows.id,
        expect.objectContaining({ limit: 200 }),
      );
    });

    it('stays on the page, featured item and rows, while a library somebody hid is read away', async () => {
      /**
       * Reads the libraries again once told to, as hiding one does.
       */
      const ReadsLibrariesAgain = ({ isTold }: { isTold: boolean }) => {
        const cache = useQueryClient();

        useEffect(() => {
          if (isTold) {
            void cache.invalidateQueries({ queryKey: libraryQueries.all().queryKey });
          }
        }, [cache, isTold]);

        return null;
      };

      fetchLibrariesMock.mockResolvedValue([films, shows]);
      fetchItemsMock.mockImplementation((libraryId: string) =>
        Promise.resolve(
          libraryId === films.id
            ? { items: several('film', 6), total: 6 }
            : { items: [heat], total: 1 },
        ),
      );

      const { rerender } = draw(
        <>
          <ReadsLibrariesAgain isTold={false} />
          <LibraryBrowser hasHero onPlay={vi.fn()} onReading={vi.fn()} />
        </>,
      );

      expect(await screen.findByRole('region', { name: 'Featured' })).toBeInTheDocument();
      expect(await screen.findByRole('region', { name: 'Recently added' })).toBeInTheDocument();

      fetchLibrariesMock.mockResolvedValue([films]);
      fetchItemsMock.mockImplementation(() => new Promise(() => {}));

      const readsBefore = fetchLibrariesMock.mock.calls.length;

      rerender(
        inShell(
          <>
            <ReadsLibrariesAgain isTold />
            <LibraryBrowser hasHero onPlay={vi.fn()} onReading={vi.fn()} />
          </>,
        ),
      );

      await waitFor(() => {
        expect(fetchLibrariesMock.mock.calls.length).toBeGreaterThan(readsBefore);
      });

      await act(async () => {
        await new Promise((settle) => setTimeout(settle, 20));
      });

      expect(fetchItemsMock).toHaveBeenCalledWith(
        films.id,
        expect.objectContaining({ limit: 200 }),
      );

      expect(screen.getByRole('region', { name: 'Featured' })).toBeInTheDocument();
      expect(screen.getByRole('region', { name: 'Recently added' })).toBeInTheDocument();
    });

    it('keeps the page up while a new first title is read for the hero after it has arrived', async () => {
      /**
       * Reads the library again once told to, as an update to it does.
       */
      const ReadsTheLibraryAgain = ({ isTold }: { isTold: boolean }) => {
        const cache = useQueryClient();

        useEffect(() => {
          if (isTold) {
            void cache.invalidateQueries({ queryKey: libraryQueries.key });
          }
        }, [cache, isTold]);

        return null;
      };
      const arrivedLater = { ...arrival, id: 'arrived-later', title: 'Arrived later' };

      const { rerender } = draw(
        <>
          <ReadsTheLibraryAgain isTold={false} />
          <LibraryBrowser hasHero onPlay={vi.fn()} onReading={vi.fn()} />
        </>,
      );

      expect(await screen.findByRole('region', { name: 'Featured' })).toBeInTheDocument();

      fetchItemsMock.mockResolvedValue({ items: [arrivedLater], total: 1 });
      fetchDetailMock.mockImplementation((id: string) =>
        id === arrivedLater.id ? new Promise<null>(() => {}) : Promise.resolve(null),
      );

      rerender(
        inShell(
          <>
            <ReadsTheLibraryAgain isTold />
            <LibraryBrowser hasHero onPlay={vi.fn()} onReading={vi.fn()} />
          </>,
        ),
      );

      await waitFor(() => {
        expect(fetchDetailMock).toHaveBeenCalledWith(arrivedLater.id);
      });

      expect(screen.getByRole('region', { name: 'Featured' })).toBeInTheDocument();
    });

    it('says which item it is showing, so the page can be lit by it', async () => {
      const onFeatureChange = vi.fn();

      draw(<LibraryBrowser hasHero onFeatureChange={onFeatureChange} onPlay={vi.fn()} />);

      await screen.findByRole('region', { name: 'Featured' });

      expect(onFeatureChange).toHaveBeenCalledWith(expect.objectContaining({ title: 'Arrival' }));
    });

    it('opens the programme when it features one of its episodes', async () => {
      fetchItemsMock.mockResolvedValue({
        items: [{ ...arrival, id: 'ep-1', seriesId: 'ted', seriesTitle: 'Ted' }],
        total: 1,
      });

      const onShow = vi.fn();
      const onPlay = vi.fn();
      const actor = userEvent.setup();

      draw(<LibraryBrowser onPlay={onPlay} onShow={onShow} hasHero />);

      await actor.click(await screen.findByRole('button', { name: /more info/i }));

      expect(onShow).toHaveBeenCalledWith('ted');
      expect(onPlay).not.toHaveBeenCalled();
    });

    it('starts a programme it features at the first episode, not the one it happened to pick', async () => {
      fetchLibrariesMock.mockResolvedValue([shows]);
      fetchItemsMock.mockResolvedValue({ items: [midSeries], total: 1 });

      const onWatch = vi.fn();
      const actor = userEvent.setup();

      draw(<LibraryBrowser onPlay={vi.fn()} onWatch={onWatch} onShow={vi.fn()} hasHero />);

      const featured = await screen.findByRole('region', { name: 'Featured' });

      await actor.click(within(featured).getByRole('button', { name: /^play$/i }));

      await waitFor(() => {
        expect(onWatch).toHaveBeenCalledWith(expect.objectContaining({ id: firstEpisode.id }), 0);
      });
    });

    it('tells what a programme it features is about, not what the episode is about', async () => {
      fetchLibrariesMock.mockResolvedValue([shows]);
      fetchItemsMock.mockResolvedValue({ items: [midSeries], total: 1 });

      draw(<LibraryBrowser onPlay={vi.fn()} onShow={vi.fn()} hasHero />);

      await screen.findByRole('region', { name: 'Featured' });

      expect(fetchShowMock).toHaveBeenCalledWith(shows.id, 'ted');
      expect(fetchDetailMock).not.toHaveBeenCalledWith(midSeries.id);
    });

    it('opens a film as itself, since it stands for nothing else', async () => {
      const onShow = vi.fn();
      const onPlay = vi.fn();
      const actor = userEvent.setup();

      draw(<LibraryBrowser onPlay={onPlay} onShow={onShow} hasHero />);

      await actor.click(await screen.findByRole('button', { name: /more info/i }));

      expect(onPlay).toHaveBeenCalled();
      expect(onShow).not.toHaveBeenCalled();
    });

    it('stays up through a search that matches nothing', async () => {
      const { rerender } = draw(<LibraryBrowser hasHero onPlay={vi.fn()} />);

      await screen.findByRole('region', { name: 'Featured' });

      fetchItemsMock.mockImplementation((_libraryId: string, options: { search?: string }) =>
        Promise.resolve(
          options.search === undefined || options.search === ''
            ? { items: [arrival], total: 1 }
            : { items: [], total: 0 },
        ),
      );

      rerender(inShell(<LibraryBrowser hasHero search="nothing matches this" onPlay={vi.fn()} />));

      expect(await screen.findByText(/Nothing matches/)).toBeInTheDocument();
      expect(screen.getByRole('region', { name: 'Featured' })).toBeInTheDocument();
    });
  });

  it('says while it is still reading, so a screen held over it can wait for something to show', async () => {
    const onReading = vi.fn();

    draw(<LibraryBrowser onPlay={vi.fn()} onReading={onReading} />);

    expect(onReading).toHaveBeenCalledWith(true);

    await waitFor(() => {
      expect(onReading).toHaveBeenLastCalledWith(false);
    });
  });

  it('reads until Coming up is in, so it never drops in after the page', async () => {
    const onReading = vi.fn();
    let answer: (shows: []) => void = () => undefined;

    fetchComingUpMock.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          answer = resolve;
        }),
    );

    draw(<LibraryBrowser onPlay={vi.fn()} onShow={vi.fn()} onReading={onReading} />);

    await waitFor(() => {
      expect(fetchComingUpMock).toHaveBeenCalled();
    });
    await waitFor(() => {
      expect(fetchItemsMock).toHaveBeenCalled();
    });
    expect(onReading).not.toHaveBeenCalledWith(false);

    answer([]);

    await waitFor(() => {
      expect(onReading).toHaveBeenLastCalledWith(false);
    });
  });

  it('shows the page where Coming up fails, and leaves asking again to it rather than going round', async () => {
    fetchComingUpMock.mockRejectedValue(new Error('down'));

    draw(<LibraryBrowser onPlay={vi.fn()} onShow={vi.fn()} onReading={vi.fn()} />);

    expect(await screen.findByRole('region', { name: 'Recently added' })).toBeInTheDocument();

    await act(async () => {
      await new Promise((settle) => setTimeout(settle, 300));
    });

    expect(screen.getByRole('region', { name: 'Recently added' })).toBeInTheDocument();
    expect(fetchComingUpMock.mock.calls.length).toBeLessThan(5);
    fetchComingUpMock.mockReset().mockResolvedValue([]);
  });

  it('reads until what the hero says of its first title is in', async () => {
    const onReading = vi.fn();
    let answer: (detail: null) => void = () => undefined;

    fetchDetailMock.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          answer = resolve;
        }),
    );

    draw(<LibraryBrowser hasHero onPlay={vi.fn()} onReading={onReading} />);

    await waitFor(() => {
      expect(fetchDetailMock).toHaveBeenCalledWith(arrival.id);
    });
    expect(onReading).not.toHaveBeenCalledWith(false);

    answer(null);

    await waitFor(() => {
      expect(onReading).toHaveBeenLastCalledWith(false);
    });
  });

  it('holds up nothing of its own while somebody else is holding the screen for it', () => {
    draw(<LibraryBrowser onPlay={vi.fn()} onReading={vi.fn()} />);

    expect(screen.queryByRole('status', { name: 'Loading your library' })).not.toBeInTheDocument();
  });

  describe('for a kids’ profile', () => {
    beforeEach(() => {
      isWatchingKidsMock.mockReturnValue(true);
      fetchComingUpMock.mockClear();
      fetchFacetsMock.mockResolvedValue({ genres: ['Animation'], decades: [], maxRating: 10 });
      fetchItemsMock.mockImplementation((_libraryId: string, options: object) =>
        Promise.resolve(
          !('kind' in options)
            ? { items: [arrival], total: 1 }
            : options.kind === 'films'
              ? { items: several('Cartoon', 5), total: 5 }
              : { items: [], total: 0 },
        ),
      );
    });

    it('draws its own rows rather than everybody’s', async () => {
      draw(<LibraryBrowser onPlay={vi.fn()} />);

      expect(await screen.findByRole('region', { name: 'Films' })).toBeInTheDocument();
      expect(screen.queryByRole('region', { name: 'Recently added' })).not.toBeInTheDocument();
    });

    it('stands its titles on their posters, more to a row', async () => {
      draw(<LibraryBrowser onPlay={vi.fn()} />);

      const rail = await screen.findByRole('region', { name: 'Films' });

      expect(rail.querySelector('ul')).toHaveClass('[--rail-per:3]', 'lg:[--rail-per:6]');
    });

    it('opens on a hero while it has watched nothing, and leaves Coming up off', async () => {
      draw(<LibraryBrowser hasHero onPlay={vi.fn()} onShow={vi.fn()} />);

      await screen.findByRole('region', { name: 'Films' });

      expect(await screen.findByRole('region', { name: 'Featured' })).toBeInTheDocument();
      expect(fetchComingUpMock).not.toHaveBeenCalled();
    });

    it('keeps its hero while it asks again for what it has watched, after failing to read it', async () => {
      /**
       * Asks again for what has been watched, once told to, as another part of the page may.
       */
      const AsksAgain = ({ isTold }: { isTold: boolean }) => {
        const cache = useQueryClient();

        useEffect(() => {
          if (isTold) {
            void cache.refetchQueries({ queryKey: viewingQueries.progress().queryKey });
          }
        }, [cache, isTold]);

        return null;
      };

      fetchWatchProgressMock
        .mockRejectedValueOnce(new TypeError('offline'))
        .mockReturnValueOnce(new Promise<WatchProgress[]>(() => undefined));

      const { rerender } = draw(
        <>
          <AsksAgain isTold={false} />
          <LibraryBrowser hasHero onPlay={vi.fn()} onShow={vi.fn()} />
        </>,
      );

      expect(await screen.findByRole('region', { name: 'Featured' })).toBeInTheDocument();

      rerender(
        inShell(
          <>
            <AsksAgain isTold />
            <LibraryBrowser hasHero onPlay={vi.fn()} onShow={vi.fn()} />
          </>,
        ),
      );

      await waitFor(() => {
        expect(fetchWatchProgressMock).toHaveBeenCalledTimes(2);
      });
      expect(screen.getByRole('region', { name: 'Featured' })).toBeInTheDocument();
    });

    it('opens on no hero once it has watched something', async () => {
      fetchWatchProgressMock.mockResolvedValueOnce([
        {
          mediaId: arrival.id,
          positionSeconds: 600,
          durationSeconds: 6000,
          isFinished: false,
          updatedAt: '2026-12-01T10:00:00.000Z',
        },
      ]);
      draw(<LibraryBrowser hasHero onPlay={vi.fn()} onShow={vi.fn()} />);

      await screen.findByRole('region', { name: 'Films' });

      expect(screen.queryByRole('region', { name: 'Featured' })).not.toBeInTheDocument();
    });
  });

  it('sets a display name so devtools can identify it', () => {
    expect(LibraryBrowser.displayName).toBe('LibraryBrowser');
  });
});
