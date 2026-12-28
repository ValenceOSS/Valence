import { useState } from 'react';
import { screen, waitFor } from '@testing-library/react';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SearchArea } from './SearchArea';
import { readsWhole } from '@ValenceScreens/testing/readsWhole';
import type { LibraryFacets, MediaSummary } from '@ValenceContracts/schemas/Library';
import type { Book } from '@ValenceContracts/schemas/Book';
import type { SearchAreaProps } from './SearchArea.types';

type Page = { items: MediaSummary[]; total: number };
type Options = {
  search?: string;
  kind?: string;
  genres?: string[];
  decades?: number[];
  yearFrom?: number;
  yearTo?: number;
  minRating?: number;
  limit?: number;
};

const fetchLibraries = vi.fn<() => Promise<{ id: string }[]>>();
const fetchLibraryItems = vi.fn<(libraryId: string, options?: Options) => Promise<Page>>();

const fetchFacets = vi.fn<() => Promise<LibraryFacets>>();

vi.mock('@ValenceClient/library/fetchLibrary', async () => {
  const { askedOfEachLibrary } = await import('@ValenceClient/testing/askedOfEachLibrary');
  const ofOne = async (libraryId: string, options?: Options) =>
    fetchLibraryItems(libraryId, options);

  return {
    fetchLibraries: async () => fetchLibraries(),
    fetchLibraryItems: ofOne,
    fetchItemsAcross: askedOfEachLibrary(ofOne),
  };
});

const findBooks = vi.fn<(query: { search?: string }) => Promise<Book[]>>();

vi.mock('@ValenceClient/books/fetchBooks', () => ({
  findBooks: (query: { search?: string }) => findBooks(query),
  bookCoverUrl: (bookId: string) => `/api/books/${bookId}/cover`,
}));

vi.mock('@ValenceClient/library/fetchFacets', () => ({
  fetchFacets: () => fetchFacets(),
}));

const findPeople = vi.hoisted(() =>
  vi.fn(() =>
    Promise.resolve([{ personId: 1245, name: 'Amy Adams', imageUrl: null, titleCount: 2 }]),
  ),
);

vi.mock('@ValenceClient/library/findPeople', () => ({ findPeople }));

const searchMusic = vi.hoisted(() =>
  vi.fn(() => Promise.resolve({ tracks: [], albums: [], artists: [], playlists: [] })),
);

vi.mock('@ValenceClient/music/fetchMusic', async () => ({
  ...(await vi.importActual<object>('@ValenceClient/music/fetchMusic')),
  searchMusic,
}));

const facets: LibraryFacets = {
  genres: ['Science fiction'],
  decades: [2010, 1990],
  maxRating: 8.4,
  audioLanguages: [],
  audioCodecs: [],
  audioChannels: [],
  occasions: [],
};

const item = (id: string, title: string, genres?: string[]): MediaSummary => ({
  id,
  libraryId: 'library-1',
  title,
  year: 2016,
  durationSeconds: 7200,
  width: 1920,
  height: 1080,
  videoCodec: 'hevc',
  videoRange: 'SDR',
  addedAt: '2026-08-10T00:00:00.000Z',
  hasPoster: true,
  hasBackdrop: true,
  hasLogo: false,
  seriesId: null,
  ...(genres === undefined ? {} : { genres }),
});

beforeEach(() => {
  searchMusic.mockClear();
  fetchLibraries.mockReset().mockResolvedValue([{ id: 'library-1' }]);
  fetchLibraryItems
    .mockReset()
    .mockResolvedValue({ items: [item('a', 'Arrival', ['Science fiction'])], total: 1 });
  fetchFacets.mockReset().mockResolvedValue(facets);
  findBooks.mockReset().mockResolvedValue([A_BOOK]);
});

const A_BOOK: Book = {
  id: 'book-1',
  libraryId: 'library-2',
  title: 'Pride and Prejudice',
  layout: 'reflow',
  direction: 'leftToRight',
  year: 1813,
  overview: null,
  genres: null,
  authors: ['Jane Austen'],
  rating: null,
  hasCover: true,
  chapterCount: 1,
  addedAt: '2026-09-18T00:00:00.000Z',
  updatedAt: '2026-09-18T00:00:00.000Z',
};

/**
 * Searches for something, with a way to open a book.
 */
const searchFor = (search: string, onOpenBook = vi.fn()) => {
  renderInAnAddress(
    <HeldSearchArea
      search={search}
      onSearchChange={vi.fn()}
      onPlay={vi.fn()}
      onInspect={vi.fn()}
      onOpenBook={onOpenBook}
    />,
  );

  return onOpenBook;
};

vi.mock('@ValenceUI/useHasScrolledPast', () => ({
  useHasScrolledPast: () => ({ mark: () => undefined, hasPassed: true }),
}));

/**
 * The search area holding its own filters, as the page holding it in the address does.
 *
 * @param props - What the search area is given, less its filters, which start as asked.
 */
const HeldSearchArea = ({
  startingFilters = new Set(),
  onFiltersChange,
  ...rest
}: Omit<SearchAreaProps, 'filters' | 'onFiltersChange'> & {
  startingFilters?: ReadonlySet<string>;
  onFiltersChange?: (next: ReadonlySet<string>) => void;
}) => {
  const [filters, setFilters] = useState(startingFilters);

  return (
    <SearchArea
      {...rest}
      filters={filters}
      onFiltersChange={(next) => {
        setFilters(next);
        onFiltersChange?.(next);
      }}
    />
  );
};

describe('SearchArea', () => {
  it('lists the people a search names, and opens one', async () => {
    const onOpenPerson = vi.fn();
    const user = userEvent.setup();

    renderInAnAddress(
      <HeldSearchArea
        search="amy"
        onSearchChange={vi.fn()}
        onPlay={vi.fn()}
        onInspect={vi.fn()}
        onOpenPerson={onOpenPerson}
      />,
    );

    expect(await screen.findByText('2 titles')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Amy Adams/ }));

    expect(onOpenPerson).toHaveBeenCalledWith(1245);
  });

  it('lists nobody where opening somebody is not offered', async () => {
    renderInAnAddress(
      <HeldSearchArea search="amy" onSearchChange={vi.fn()} onPlay={vi.fn()} onInspect={vi.fn()} />,
    );

    await waitFor(() => {
      expect(fetchLibraryItems).toHaveBeenCalled();
    });

    expect(screen.queryByText('Amy Adams')).not.toBeInTheDocument();
  });

  it('offers somewhere to type', async () => {
    renderInAnAddress(
      <HeldSearchArea search="" onSearchChange={vi.fn()} onPlay={vi.fn()} onInspect={vi.fn()} />,
    );

    expect(await screen.findByRole('searchbox')).toBeInTheDocument();
  });

  it('asks the server rather than sifting what happened to arrive', async () => {
    renderInAnAddress(
      <HeldSearchArea
        search="arrival"
        onSearchChange={vi.fn()}
        onPlay={vi.fn()}
        onInspect={vi.fn()}
      />,
    );

    await waitFor(() => {
      expect(fetchLibraryItems).toHaveBeenCalledWith(
        'library-1',
        expect.objectContaining({ search: 'arrival' }),
      );
    });
  });

  it('keeps what was found on the page until the next answer comes', async () => {
    const user = userEvent.setup();
    const answer: { give: (page: Page) => void } = { give: () => undefined };

    renderInAnAddress(
      <HeldSearchArea search="arr" onSearchChange={vi.fn()} onPlay={vi.fn()} onInspect={vi.fn()} />,
    );

    expect((await screen.findAllByText('Arrival')).length).toBeGreaterThan(0);

    fetchLibraryItems.mockImplementation(
      () =>
        new Promise((resolve) => {
          answer.give = resolve;
        }),
    );
    await user.type(screen.getByRole('searchbox'), 'a');
    await waitFor(() => {
      expect(fetchLibraryItems).toHaveBeenCalledWith(
        'library-1',
        expect.objectContaining({ search: 'arra' }),
      );
    });

    expect(screen.getAllByText('Arrival').length).toBeGreaterThan(0);
    expect(screen.getByLabelText(/^Searching/)).toBeInTheDocument();

    answer.give({ items: [item('b', 'Arrakis')], total: 1 });

    expect((await screen.findAllByText('Arrakis')).length).toBeGreaterThan(0);
    expect(screen.queryByText('Arrival')).not.toBeInTheDocument();
  });

  it('narrows to one kind of thing on request', async () => {
    const user = userEvent.setup();

    renderInAnAddress(
      <HeldSearchArea search="" onSearchChange={vi.fn()} onPlay={vi.fn()} onInspect={vi.fn()} />,
    );
    await user.click(await screen.findByRole('button', { name: 'Search in' }));
    await user.click(await screen.findByRole('menuitemradio', { name: 'Films' }));

    await waitFor(() => {
      expect(fetchLibraryItems).toHaveBeenCalledWith(
        'library-1',
        expect.objectContaining({ kind: 'films' }),
      );
    });
  });

  it('offers the genres the library actually has', async () => {
    renderInAnAddress(
      <HeldSearchArea search="" onSearchChange={vi.fn()} onPlay={vi.fn()} onInspect={vi.fn()} />,
    );

    await userEvent.setup().click(await screen.findByRole('button', { name: 'Genre' }));

    expect(
      await screen.findByRole('menuitemcheckbox', { name: 'Science fiction' }),
    ).toBeInTheDocument();
  });

  it('shows what it found', async () => {
    renderInAnAddress(
      <HeldSearchArea search="" onSearchChange={vi.fn()} onPlay={vi.fn()} onInspect={vi.fn()} />,
    );

    expect(await screen.findByRole('button', { name: /Arrival/ })).toBeInTheDocument();
  });

  it('says how to get back when nothing matches everything asked', async () => {
    const user = userEvent.setup();

    renderInAnAddress(
      <HeldSearchArea search="" onSearchChange={vi.fn()} onPlay={vi.fn()} onInspect={vi.fn()} />,
    );
    await user.click(await screen.findByRole('button', { name: 'Search in' }));
    await user.click(await screen.findByRole('menuitemradio', { name: 'Films' }));
    fetchLibraryItems.mockResolvedValue({ items: [], total: 0 });

    expect(await screen.findByText(/Try removing one/)).toBeInTheDocument();
  });

  it('takes the genre off on request, from the chip that says it is on', async () => {
    const onFiltersChange = vi.fn();
    const user = userEvent.setup();

    renderInAnAddress(
      <HeldSearchArea
        search=""
        onSearchChange={vi.fn()}
        startingFilters={new Set(['genre:Science fiction'])}
        onFiltersChange={onFiltersChange}
        onPlay={vi.fn()}
        onInspect={vi.fn()}
      />,
    );
    await user.click(await screen.findByRole('button', { name: 'Clear all' }));

    expect(onFiltersChange).toHaveBeenCalledWith(new Set());
  });

  it('draws a programme once rather than once per episode', async () => {
    fetchLibraryItems.mockResolvedValue({
      items: [
        { ...item('e1', 'Pilot'), seriesId: 'ted', seriesTitle: 'Ted Lasso', episodeNumber: 1 },
        { ...item('e2', 'Biscuits'), seriesId: 'ted', seriesTitle: 'Ted Lasso', episodeNumber: 2 },
      ],
      total: 2,
    });

    renderInAnAddress(
      <HeldSearchArea search="" onSearchChange={vi.fn()} onPlay={vi.fn()} onInspect={vi.fn()} />,
    );

    expect(await screen.findByText(readsWhole('1 result'))).toBeInTheDocument();
  });

  it('opens the programme rather than the episode when a programme is chosen', async () => {
    fetchLibraryItems.mockResolvedValue({
      items: [
        { ...item('e1', 'Pilot'), seriesId: 'ted', seriesTitle: 'Ted Lasso', episodeNumber: 1 },
        { ...item('e2', 'Biscuits'), seriesId: 'ted', seriesTitle: 'Ted Lasso', episodeNumber: 2 },
      ],
      total: 2,
    });

    const onOpenShow = vi.fn();
    const onInspect = vi.fn();

    renderInAnAddress(
      <HeldSearchArea
        search=""
        onSearchChange={vi.fn()}
        onPlay={vi.fn()}
        onInspect={onInspect}
        onOpenShow={onOpenShow}
      />,
    );

    await userEvent.setup().click(await screen.findByRole('button', { name: /Ted Lasso/ }));

    expect(onOpenShow).toHaveBeenCalledOnce();
    expect(onInspect).not.toHaveBeenCalled();
  });

  it('replaces the whole result set on a filter change, not only the cards that differ', async () => {
    const user = userEvent.setup();

    renderInAnAddress(
      <HeldSearchArea search="" onSearchChange={vi.fn()} onPlay={vi.fn()} onInspect={vi.fn()} />,
    );

    const before = await screen.findByRole('button', { name: /Arrival/ });

    await user.click(await screen.findByRole('button', { name: 'Search in' }));
    await user.click(await screen.findByRole('menuitemradio', { name: 'Films' }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Arrival/ })).not.toBe(before);
    });
  });

  it('keeps the narrower filters in a panel until they are asked for', async () => {
    renderInAnAddress(
      <HeldSearchArea search="" onSearchChange={vi.fn()} onPlay={vi.fn()} onInspect={vi.fn()} />,
    );

    await screen.findByRole('group', { name: 'Filter the library' });

    expect(screen.queryByRole('menuitemcheckbox', { name: '1990s' })).not.toBeInTheDocument();
  });

  it('asks for any of the decades chosen', async () => {
    const user = userEvent.setup();

    renderInAnAddress(
      <HeldSearchArea search="" onSearchChange={vi.fn()} onPlay={vi.fn()} onInspect={vi.fn()} />,
    );
    await user.click(await screen.findByRole('button', { name: 'Decade' }));
    await user.click(await screen.findByRole('menuitemcheckbox', { name: '1990s' }));

    await waitFor(() => {
      expect(fetchLibraryItems).toHaveBeenCalledWith(
        'library-1',
        expect.objectContaining({ decades: [1990] }),
      );
    });
  });

  it('asks for a rating floor', async () => {
    const user = userEvent.setup();

    renderInAnAddress(
      <HeldSearchArea search="" onSearchChange={vi.fn()} onPlay={vi.fn()} onInspect={vi.fn()} />,
    );
    await user.click(await screen.findByRole('button', { name: 'Rating' }));
    await user.click(await screen.findByRole('menuitemradio', { name: '8+' }));

    await waitFor(() => {
      expect(fetchLibraryItems).toHaveBeenCalledWith(
        'library-1',
        expect.objectContaining({ minRating: 8 }),
      );
    });
  });

  it('says how many of each kind of filter are on', async () => {
    const user = userEvent.setup();

    renderInAnAddress(
      <HeldSearchArea search="" onSearchChange={vi.fn()} onPlay={vi.fn()} onInspect={vi.fn()} />,
    );
    await user.click(await screen.findByRole('button', { name: 'Decade' }));
    await user.click(await screen.findByRole('menuitemcheckbox', { name: '1990s' }));
    await user.keyboard('{Escape}');

    expect(await screen.findByRole('button', { name: 'Decade' })).toHaveTextContent('1');
  });

  it('takes every filter off at once when asked to clear', async () => {
    const user = userEvent.setup();

    renderInAnAddress(
      <HeldSearchArea search="" onSearchChange={vi.fn()} onPlay={vi.fn()} onInspect={vi.fn()} />,
    );
    await user.click(await screen.findByRole('button', { name: 'Decade' }));
    await user.click(await screen.findByRole('menuitemcheckbox', { name: '1990s' }));
    await user.keyboard('{Escape}');
    await user.click(await screen.findByRole('button', { name: 'Clear all' }));

    expect(screen.queryByRole('list', { name: 'Applied filters' })).not.toBeInTheDocument();
  });

  it('offers nothing that would only lead to an empty page', async () => {
    fetchFacets.mockResolvedValue({
      genres: [],
      decades: [1990],
      maxRating: 0,
      audioLanguages: [],
      audioCodecs: [],
      audioChannels: [],
      occasions: [],
    });

    renderInAnAddress(
      <HeldSearchArea search="" onSearchChange={vi.fn()} onPlay={vi.fn()} onInspect={vi.fn()} />,
    );
    await screen.findByRole('button', { name: 'Decade' });

    expect(screen.queryByRole('button', { name: 'Rating' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Genre' })).not.toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(SearchArea.displayName).toBe('SearchArea');
  });

  it('finds books by what was typed, beside films and shows', async () => {
    searchFor('austen');

    expect(await screen.findByText('Pride and Prejudice')).toBeInTheDocument();
    expect(findBooks).toHaveBeenCalledWith({ search: 'austen' });
    expect(screen.getByText(readsWhole('2 results'))).toBeInTheDocument();
  });

  it('opens a book chosen from the results', async () => {
    const onOpenBook = searchFor('austen');

    await userEvent.click(await screen.findByText('Pride and Prejudice'));

    expect(onOpenBook).toHaveBeenCalledWith(A_BOOK);
  });

  it('looks for no books until something has been typed', async () => {
    searchFor('');

    await screen.findByText('Arrival');

    expect(findBooks).not.toHaveBeenCalled();
  });

  it('looks for music and books only while nothing narrows the search they cannot honour', async () => {
    renderInAnAddress(
      <HeldSearchArea
        search="austen"
        startingFilters={new Set(['occasion:christmas'])}
        onSearchChange={vi.fn()}
        onPlay={vi.fn()}
        onInspect={vi.fn()}
        onOpenBook={vi.fn()}
      />,
    );

    await screen.findByText('Arrival');

    expect(searchMusic).not.toHaveBeenCalled();
    expect(findBooks).not.toHaveBeenCalled();
  });

  it('looks for music by what was typed where nothing narrows the search', async () => {
    searchFor('austen');

    await waitFor(() => {
      expect(searchMusic).toHaveBeenCalledWith('austen');
    });
  });

  it('searches only books when only books are wanted', async () => {
    searchFor('austen');

    await userEvent.click(await screen.findByRole('button', { name: 'Search in' }));
    await userEvent.click(await screen.findByRole('menuitemradio', { name: 'Books' }));

    await waitFor(() => {
      expect(screen.queryByText('Arrival')).not.toBeInTheDocument();
    });
    expect(screen.getByText('Pride and Prejudice')).toBeInTheDocument();
  });
});
