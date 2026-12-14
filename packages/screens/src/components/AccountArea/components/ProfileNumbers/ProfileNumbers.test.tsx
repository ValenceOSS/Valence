import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { fetchHistorySummary } from '@ValenceClient/history/fetchHistory';
import { fetchLibraries } from '@ValenceClient/library/fetchLibrary';
import type * as FetchLibraryModule from '@ValenceClient/library/fetchLibrary';
import { aLibrary } from '@ValenceClient/testing/aLibrary';
import type { HistorySummary } from '@ValenceContracts/schemas/HistorySummary';
import type { LibraryKind } from '@ValenceContracts/schemas/Library';
import { ProfileNumbers } from './ProfileNumbers';

vi.mock('@ValenceClient/history/fetchHistory', () => ({
  fetchHistorySummary: vi.fn(),
  fetchHistory: vi.fn(),
  A_PAGE: 30,
}));

vi.mock('@ValenceClient/library/fetchLibrary', async (importOriginal) => ({
  ...(await importOriginal<typeof FetchLibraryModule>()),
  fetchLibraries: vi.fn(),
}));

const SUMMARY: HistorySummary = {
  watching: {
    secondsWatched: 45_000,
    filmsFinished: 12,
    episodesFinished: 48,
    showsWatched: 3,
  },
  music: { secondsListened: 7_200, plays: 36 },
  books: {
    booksFinished: 4,
    booksStarted: 2,
    audiobooksFinished: 1,
    secondsListened: 36_000,
  },
};

const NOTHING: HistorySummary = {
  watching: {
    secondsWatched: 0,
    filmsFinished: 0,
    episodesFinished: 0,
    showsWatched: 0,
  },
  music: { secondsListened: 0, plays: 0 },
  books: {
    booksFinished: 0,
    booksStarted: 0,
    audiobooksFinished: 0,
    secondsListened: 0,
  },
};

/**
 * Has the server hold one library of each kind given.
 *
 * @param kinds - The kinds of library.
 */
const librariesOf = (...kinds: LibraryKind[]) => {
  vi.mocked(fetchLibraries).mockResolvedValue(
    kinds.map((kind, at) =>
      aLibrary({ id: `00000000-0000-4000-8000-${at.toString().padStart(12, '0')}`, kind }),
    ),
  );
};

beforeEach(() => {
  vi.mocked(fetchHistorySummary).mockReset().mockResolvedValue(SUMMARY);
  vi.mocked(fetchLibraries).mockReset();
  librariesOf('movies', 'anime', 'music', 'books', 'audiobooks');
});

/**
 * Finds the row of one kind by its name.
 *
 * @param name - The kind's name.
 * @returns The row.
 */
const rowOf = async (name: string) => {
  const title = await screen.findByText(name);
  const row = title.closest('[data-slot="setting-row"]');

  if (!(row instanceof HTMLElement)) {
    throw new Error(`No row for ${name}`);
  }

  return row;
};

describe('ProfileNumbers', () => {
  it('shows films, series and anime together, then music, then books, over the last year', async () => {
    renderInAnAddress(<ProfileNumbers />);

    const watching = await rowOf('Films and shows');

    expect(fetchHistorySummary).toHaveBeenCalledWith('year');
    expect(screen.getByRole('button', { name: 'How far back to look' })).toHaveTextContent(
      'Last year',
    );
    expect(watching).toHaveTextContent('12 films · 48 episodes · 3 shows');
    expect(watching).toHaveTextContent('12 h 30 min');
    expect(await rowOf('Music')).toHaveTextContent('36 plays');
    expect(await rowOf('Books')).toHaveTextContent(
      '4 books read · 2 on the go · 1 audiobook finished',
    );
  });

  it('leaves out the rows and counts for kinds of library the server does not have', async () => {
    librariesOf('shows', 'books');

    renderInAnAddress(<ProfileNumbers />);

    const books = await rowOf('Books');

    expect(screen.getByText('Films and shows')).toBeInTheDocument();
    expect(screen.queryByText('Music')).not.toBeInTheDocument();
    expect(books).toHaveTextContent('4 books read · 2 on the go');
    expect(books).not.toHaveTextContent('10 h');
  });

  it('says no count that is nought', async () => {
    vi.mocked(fetchHistorySummary).mockResolvedValue({
      ...SUMMARY,
      watching: { ...SUMMARY.watching, filmsFinished: 0 },
    });

    renderInAnAddress(<ProfileNumbers />);

    const watching = await rowOf('Films and shows');

    expect(watching).toHaveTextContent('48 episodes · 3 shows');
    expect(watching).not.toHaveTextContent('films');
  });

  it('leaves out a kind with nothing in the range', async () => {
    vi.mocked(fetchHistorySummary).mockResolvedValue({ ...SUMMARY, music: NOTHING.music });

    renderInAnAddress(<ProfileNumbers />);

    expect(await screen.findByText('Films and shows')).toBeInTheDocument();
    expect(screen.queryByText('Music')).not.toBeInTheDocument();
  });

  it('sums up over all time once that is chosen', async () => {
    const user = userEvent.setup();

    renderInAnAddress(<ProfileNumbers />);

    vi.mocked(fetchHistorySummary).mockResolvedValue({
      ...SUMMARY,
      watching: { ...SUMMARY.watching, filmsFinished: 90 },
    });

    await user.click(await screen.findByRole('button', { name: 'How far back to look' }));
    await user.click(await screen.findByRole('menuitemradio', { name: 'All time' }));

    expect(await screen.findByText(/90 films/u)).toBeInTheDocument();
    expect(fetchHistorySummary).toHaveBeenLastCalledWith('all');
  });

  it('says nothing was watched, played or read rather than showing rows of noughts', async () => {
    vi.mocked(fetchHistorySummary).mockResolvedValue(NOTHING);

    renderInAnAddress(<ProfileNumbers />);

    expect(
      await screen.findByText('Nothing watched, played or read in this time. It all adds up here.'),
    ).toBeInTheDocument();
  });

  it('shows nothing where the figures could not be read', async () => {
    vi.mocked(fetchHistorySummary).mockRejectedValue(new Error('offline'));

    const { container } = renderInAnAddress(<ProfileNumbers />);

    await vi.waitFor(() => {
      expect(fetchHistorySummary).toHaveBeenCalled();
    });

    expect(container).toBeEmptyDOMElement();
  });

  it('names itself for React DevTools', () => {
    expect(ProfileNumbers.displayName).toBe('ProfileNumbers');
  });
});
