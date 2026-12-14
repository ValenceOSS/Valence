import { screen, waitFor } from '@testing-library/react';
import { renderInAShell } from '@ValenceScreens/testing/renderInAShell';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { HistoryPanel } from './HistoryPanel';
import type { Viewing } from '@ValenceContracts/schemas/Viewing';
import type { BookReading } from '@ValenceContracts/schemas/Book';
import type * as Notify from '@ValenceUI/notify';

const { fetchMock, forgetOneMock, forgetAllMock, readingMock, forgetReadingMock, failedMock } =
  vi.hoisted(() => ({
    fetchMock: vi.fn(),
    forgetOneMock: vi.fn(),
    forgetAllMock: vi.fn(),
    readingMock: vi.fn(),
    forgetReadingMock: vi.fn(),
    failedMock: vi.fn(),
  }));

vi.mock('@ValenceUI/notify', async (importOriginal) => {
  const actual = await importOriginal<typeof Notify>();

  return { ...actual, notify: { ...actual.notify, failed: failedMock } };
});

vi.mock('@ValenceClient/books/fetchBooks', () => ({
  bookCoverUrl: (bookId: string) => `/api/books/${bookId}/cover`,
  fetchReading: readingMock,
  forgetReading: forgetReadingMock,
}));

vi.mock('@ValenceClient/history/fetchHistory', () => ({
  fetchHistory: fetchMock,
  forgetViewing: forgetOneMock,
  forgetHistory: forgetAllMock,
  A_PAGE: 30,
}));

const NOW = new Date('2026-08-14T12:00:00.000Z');

const viewing = (overrides: Partial<Viewing> = {}): Viewing => ({
  id: 'viewing-1',
  mediaItemId: 'media-1',
  title: 'Arrival',
  seriesTitle: null,
  seriesId: null,
  seasonNumber: null,
  episodeNumber: null,
  startedAt: '2026-08-14T09:00:00.000Z',
  lastWatchedAt: '2026-08-14T11:00:00.000Z',
  secondsWatched: 7_200,
  isFinished: false,
  ...overrides,
});

const aFullPage = [...Array.from({ length: 30 }).keys()].map((index) =>
  viewing({ id: `viewing-${index.toString()}`, title: `Film ${index.toString()}` }),
);

const aBook = (overrides: Partial<BookReading> = {}): BookReading => ({
  book: {
    id: 'book-1',
    libraryId: 'library-1',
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
    addedAt: '2026-08-01T00:00:00.000Z',
    updatedAt: '2026-08-01T00:00:00.000Z',
  },
  chapterId: 'chapter-1',
  chapterTitle: 'Pride and Prejudice',
  pageNumber: null,
  pageCount: null,
  fraction: 0.34,
  isFinished: false,
  updatedAt: '2026-08-14T11:30:00.000Z',
  ...overrides,
});

beforeEach(() => {
  readingMock.mockReset().mockResolvedValue([]);
  forgetReadingMock.mockReset().mockResolvedValue(true);
  fetchMock.mockReset().mockResolvedValue([viewing()]);
  forgetOneMock.mockReset().mockResolvedValue(true);
  forgetAllMock.mockReset().mockResolvedValue(1);
});

describe('a viewer’s history', () => {
  it('lists what was watched', async () => {
    renderInAShell(<HistoryPanel now={NOW} />);

    expect(await screen.findByText('Arrival')).toBeInTheDocument();
  });

  it('says when it was watched in words', async () => {
    renderInAShell(<HistoryPanel now={NOW} />);

    expect(await screen.findByText(/An hour ago/)).toBeInTheDocument();
  });

  it('says how long was actually spent, not how long the thing is', async () => {
    renderInAShell(<HistoryPanel now={NOW} />);

    expect(await screen.findByText(/watched/)).toBeInTheDocument();
  });

  it('names the series an episode belongs to', async () => {
    fetchMock.mockResolvedValue([viewing({ title: 'Episode 1', seriesTitle: 'Yamada-kun' })]);

    renderInAShell(<HistoryPanel now={NOW} />);

    expect(await screen.findByText(/Yamada-kun/)).toBeInTheDocument();
  });

  it('marks something finished, since that is the question being asked of it', async () => {
    fetchMock.mockResolvedValue([viewing({ isFinished: true })]);

    renderInAShell(<HistoryPanel now={NOW} />);

    expect(await screen.findByText('Finished')).toBeInTheDocument();
  });

  it('still shows a viewing whose item has left the library', async () => {
    fetchMock.mockResolvedValue([viewing({ title: null })]);

    renderInAShell(<HistoryPanel now={NOW} />);

    expect(await screen.findByText('No longer in the library')).toBeInTheDocument();
  });

  it('says so plainly when nothing has been watched', async () => {
    fetchMock.mockResolvedValue([]);

    renderInAShell(<HistoryPanel now={NOW} />);

    expect(await screen.findByText(/Nothing yet/)).toBeInTheDocument();
  });

  it('lets a viewer forget one thing', async () => {
    renderInAShell(<HistoryPanel now={NOW} />);

    await userEvent.click(await screen.findByRole('button', { name: 'Remove Arrival' }));

    expect(forgetOneMock).toHaveBeenCalledWith('viewing-1');

    await waitFor(() => {
      expect(screen.queryByText('Arrival')).not.toBeInTheDocument();
    });
  });

  it('lists a film watched twice once, and forgets both viewings of it', async () => {
    fetchMock.mockResolvedValue([
      viewing({ id: 'viewing-2', lastWatchedAt: '2026-08-14T11:00:00.000Z' }),
      viewing({ id: 'viewing-1', lastWatchedAt: '2026-08-10T11:00:00.000Z' }),
    ]);

    renderInAShell(<HistoryPanel now={NOW} />);

    expect(await screen.findAllByText('Arrival')).toHaveLength(1);

    await userEvent.click(screen.getByRole('button', { name: 'Remove Arrival' }));

    await waitFor(() => {
      expect(forgetOneMock).toHaveBeenCalledWith('viewing-1');
    });
    expect(forgetOneMock).toHaveBeenCalledWith('viewing-2');
  });

  it('puts a row back when the server would not forget it', async () => {
    forgetOneMock.mockResolvedValue(false);

    renderInAShell(<HistoryPanel now={NOW} />);

    await userEvent.click(await screen.findByRole('button', { name: 'Remove Arrival' }));

    expect(await screen.findByText('Arrival')).toBeInTheDocument();
  });

  it('lets a viewer forget the lot', async () => {
    forgetAllMock.mockImplementation(() => {
      fetchMock.mockResolvedValue([]);

      return Promise.resolve(true);
    });

    renderInAShell(<HistoryPanel now={NOW} />);

    await screen.findByText('Arrival');

    await userEvent.click(screen.getByRole('button', { name: /Clear all history/ }));

    expect(forgetAllMock).toHaveBeenCalled();
    expect(await screen.findByText(/Nothing yet/)).toBeInTheDocument();
  });

  it('says so when the reading history could not be cleared with it', async () => {
    forgetReadingMock.mockResolvedValue(false);

    renderInAShell(<HistoryPanel now={NOW} />);

    await userEvent.click(await screen.findByRole('button', { name: /Clear all history/ }));

    await waitFor(() => {
      expect(failedMock).toHaveBeenCalledWith('Your history couldn’t be cleared.');
    });
  });

  it('offers more only when a full page came back', async () => {
    renderInAShell(<HistoryPanel now={NOW} />);

    await screen.findByText('Arrival');

    expect(screen.queryByRole('button', { name: 'Show more' })).not.toBeInTheDocument();
  });

  it('asks for the next page from where the last one ended', async () => {
    fetchMock.mockResolvedValueOnce(aFullPage).mockResolvedValueOnce([viewing({ id: 'later' })]);

    renderInAShell(<HistoryPanel now={NOW} />);

    await userEvent.click(await screen.findByRole('button', { name: 'Show more' }));

    expect(fetchMock).toHaveBeenLastCalledWith(30);
  });

  it('stops offering more once a short page comes back', async () => {
    fetchMock.mockResolvedValueOnce(aFullPage).mockResolvedValueOnce([viewing({ id: 'later' })]);

    renderInAShell(<HistoryPanel now={NOW} />);

    await userEvent.click(await screen.findByRole('button', { name: 'Show more' }));

    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'Show more' })).not.toBeInTheDocument();
    });
  });

  it('says viewings are forgotten eventually, where somebody will read it', async () => {
    renderInAShell(<HistoryPanel now={NOW} />);

    expect(await screen.findByText(/deleted automatically after one year/)).toBeInTheDocument();
  });

  it('lists what was read beside what was watched, most recent first', async () => {
    readingMock.mockResolvedValue([aBook()]);

    renderInAShell(<HistoryPanel now={NOW} />);

    const book = await screen.findByText('Pride and Prejudice');
    const film = screen.getByText('Arrival');

    expect(book.compareDocumentPosition(film) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('says how far into an ebook somebody got', async () => {
    readingMock.mockResolvedValue([aBook()]);

    renderInAShell(<HistoryPanel now={NOW} />);

    expect(await screen.findByText(/34% read/)).toBeInTheDocument();
  });

  it('shows how far into a comic somebody got on its Read button', async () => {
    readingMock.mockResolvedValue([
      aBook({ fraction: null, pageNumber: 21, pageCount: 28, chapterTitle: 'Chapter 12' }),
    ]);

    renderInAShell(<HistoryPanel now={NOW} />);

    await screen.findByRole('button', { name: /^Continue reading/u });

    expect(screen.getByRole('img', { name: '79% watched' })).toBeInTheDocument();
  });

  it('offers to start a book part read again, but not one finished', async () => {
    readingMock.mockResolvedValue([
      aBook(),
      aBook({ book: { ...aBook().book, id: 'book-2', title: 'Emma' }, isFinished: true }),
    ]);

    renderInAShell(<HistoryPanel now={NOW} />);

    expect(await screen.findByRole('button', { name: /^Continue reading/u })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Read$/u })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Start again' })).toHaveLength(1);
  });

  it('says so, rather than opening where it was left, when a book cannot be started again', async () => {
    readingMock.mockResolvedValue([aBook()]);

    renderInAShell(<HistoryPanel now={NOW} />);

    await userEvent.click(await screen.findByRole('button', { name: 'Start again' }));

    await waitFor(() => {
      expect(failedMock).toHaveBeenCalledWith('Couldn’t open this book.');
    });
  });

  it('says which page of which chapter somebody got to in a comic', async () => {
    readingMock.mockResolvedValue([
      aBook({ fraction: null, pageNumber: 11, pageCount: 40, chapterTitle: 'Chapter 12' }),
    ]);

    renderInAShell(<HistoryPanel now={NOW} />);

    expect(await screen.findByText(/Chapter 12 · page 12 of 40/)).toBeInTheDocument();
  });

  it('forgets a book somebody no longer wants in their history', async () => {
    readingMock.mockResolvedValue([aBook()]);

    renderInAShell(<HistoryPanel now={NOW} />);

    await userEvent.click(
      await screen.findByRole('button', { name: 'Remove Pride and Prejudice' }),
    );

    await waitFor(() => {
      expect(screen.queryByText('Pride and Prejudice')).not.toBeInTheDocument();
    });
    expect(forgetReadingMock).toHaveBeenCalledWith('book-1');
  });

  it('forgets what was read along with everything else', async () => {
    readingMock.mockResolvedValue([aBook()]);

    renderInAShell(<HistoryPanel now={NOW} />);

    await userEvent.click(await screen.findByRole('button', { name: /Clear all history/ }));

    await waitFor(() => {
      expect(forgetReadingMock).toHaveBeenCalledWith();
    });
  });

  it('puts the season and episode before an episode’s name', async () => {
    fetchMock.mockResolvedValue([
      viewing({ title: 'Pilot', seriesTitle: 'Severance', seasonNumber: 1, episodeNumber: 3 }),
    ]);

    renderInAShell(<HistoryPanel now={NOW} />);

    expect(await screen.findByText('S1 E3 · Pilot')).toBeInTheDocument();
  });

  it('names the programme with the episode under it, and carries on where it was left', async () => {
    const setStartOverride = vi.fn();

    fetchMock.mockResolvedValue([
      viewing({ title: 'Pilot', seriesTitle: 'Severance', mediaItemId: 'episode-1' }),
    ]);

    renderInAShell(<HistoryPanel now={NOW} />, {
      progress: new Map([
        [
          'episode-1',
          {
            mediaId: 'episode-1',
            positionSeconds: 600,
            durationSeconds: 3000,
            isFinished: false,
            updatedAt: '2026-08-14T11:00:00.000Z',
          },
        ],
      ]),
      setStartOverride,
    });

    expect(await screen.findByText('Severance')).toBeInTheDocument();
    expect(screen.getByText('Pilot')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Resume from 10:00/u }));

    expect(setStartOverride).toHaveBeenCalledWith({ mediaId: 'episode-1', seconds: 600 });

    await userEvent.click(screen.getByRole('button', { name: 'Start again' }));

    expect(setStartOverride).toHaveBeenLastCalledWith({ mediaId: 'episode-1', seconds: 0 });
  });
});
