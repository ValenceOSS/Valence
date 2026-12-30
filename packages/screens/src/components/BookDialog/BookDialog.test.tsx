import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { forgetPlatform } from '@ValenceClient/platform/installPlatform';
import {
  forgetTheKeptListening,
  theKeptListening,
} from '@ValenceClient/downloads/theKeptListening';
import { aFakeListeningFiles } from '@ValenceClient/testing/aFakeListeningFiles';
import { installATestClient } from '@ValenceScreens/testing/installATestClient';
import { renderInAShell } from '@ValenceScreens/testing/renderInAShell';
import { BookDialog } from './BookDialog';
import type { useAudiobookCoverShape } from '@ValenceClient/books/useAudiobookCoverShape';
import type {
  BookChapter,
  ReadingProgress,
  Book,
  BookDetail,
  BookReading,
  ListeningProgress,
} from '@ValenceContracts/schemas/Book';

const heardShape = vi.hoisted(() => vi.fn<typeof useAudiobookCoverShape>(() => 'square'));

vi.mock('@ValenceClient/books/useAudiobookCoverShape', () => ({
  useAudiobookCoverShape: heardShape,
}));

const BOOK_ID = '6f4e0c1a-8b0b-4c55-9d7d-6a6a7f0c0001';

const A_BOOK: Book = {
  id: BOOK_ID,
  libraryId: '2b6f0cc9-04f0-4f26-9f1a-1d5b2ea92d9f',
  title: 'Pride and Prejudice',
  layout: 'reflow',
  direction: 'leftToRight',
  year: 1813,
  overview: 'It is a truth universally acknowledged.',
  genres: ['Romance'],
  authors: ['Jane Austen'],
  rating: null,
  hasCover: true,
  chapterCount: 1,
  addedAt: '2026-09-18T00:00:00.000Z',
  updatedAt: '2026-09-18T00:00:00.000Z',
};

/**
 * Serves the book, where somebody is in it and has got to hearing it, and nothing rated.
 */
const serve = (
  readings: BookReading[] = [],
  book: Book = A_BOOK,
  heard: ListeningProgress | null = null,
  chapters: BookChapter[] = [],
  progress: ReadingProgress[] = [],
  details: object | null = null,
) => {
  vi.stubGlobal(
    'fetch',
    vi.fn((input: string) => {
      const answers: Record<string, object> = {
        [`/api/books/${BOOK_ID}`]: { book, chapters },
        [`/api/books/${BOOK_ID}/progress`]: { progress },
        '/api/reading': { readings },
        [`/api/books/${BOOK_ID}/listening`]: { progress: heard },
        '/api/ratings': { ratings: [] },
        [`/api/books/${BOOK_ID}/rating/household`]: { average: null, count: 0 },
        ...(details === null ? {} : { [`/api/book-details?bookId=${BOOK_ID}`]: details }),
      };
      const body = answers[input];

      return Promise.resolve(
        body === undefined
          ? new Response('{}', { status: 404 })
          : new Response(JSON.stringify(body), { status: 200 }),
      );
    }),
  );
};

/**
 * Opens the dialog on the book.
 */
const open = (overrides: Partial<Parameters<typeof BookDialog>[0]> = {}) => {
  const handlers = {
    onClose: vi.fn(),
    onRead: vi.fn(),
    onReadChapter: vi.fn(),
    onToggleKept: vi.fn(),
    onRate: vi.fn(),
    onShare: vi.fn(),
    onOpenBook: vi.fn(),
  };

  renderInAShell(<BookDialog bookId={BOOK_ID} isKept={false} {...handlers} {...overrides} />);

  return handlers;
};

/**
 * The cover drawn at the head of the dialog, once the book has come.
 *
 * @param title - The book's title, to wait for.
 * @returns The cover.
 */
const theCover = async (title = A_BOOK.title) => {
  await screen.findByRole('heading', { name: title });

  return screen
    .getAllByRole('presentation')
    .find((one) => one.tagName === 'IMG' && (one.getAttribute('src') ?? '').includes(BOOK_ID));
};

beforeEach(() => {
  installATestClient();
  serve();
  heardShape.mockReset();
  heardShape.mockReturnValue('square');
});

afterEach(() => {
  forgetPlatform();
  vi.unstubAllGlobals();
});

describe('BookDialog', () => {
  it('says what the book is, who wrote it and what it is about', async () => {
    open();

    expect(await screen.findByRole('heading', { name: 'Pride and Prejudice' })).toBeInTheDocument();
    expect(screen.getByText('Jane Austen')).toBeInTheDocument();
    expect(screen.getAllByText(/\b1813\b/u).length).toBeGreaterThan(0);
    expect(screen.getByText('It is a truth universally acknowledged.')).toBeInTheDocument();
    expect(screen.getByText('Romance')).toBeInTheDocument();
  });

  it('cuts what it is about to a few lines, so a long one leaves the rest within reach', async () => {
    open();

    const about = await screen.findByText('It is a truth universally acknowledged.');

    expect(about.style.getPropertyValue('--lines')).toBe('5');
  });

  it('says what a matched audiobook is called in full, who reads it, who published it, whether it is abridged and how long it lasts', async () => {
    serve(
      [],
      {
        ...A_BOOK,
        layout: 'audio',
        hasText: false,
        hasAudio: true,
        subtitle: 'A Novel',
        narrators: ['Sam Reader'],
        publisher: 'Big House',
        language: 'English',
        isAbridged: false,
      },
      null,
      [
        {
          id: `${BOOK_ID.slice(0, -2)}11`,
          bookId: BOOK_ID,
          number: 1,
          title: 'One',
          format: 'm4b',
          pageCount: null,
          durationSeconds: 7_500,
          addedAt: '2026-09-18T00:00:00.000Z',
        },
      ],
    );
    open({ onListen: vi.fn() });

    expect(await screen.findByText('A Novel')).toBeInTheDocument();
    expect(screen.getByText('Read by Sam Reader')).toBeInTheDocument();
    expect(screen.getByText('Big House')).toBeInTheDocument();
    expect(screen.getByText('English')).toBeInTheDocument();
    expect(screen.getAllByText(/2 h 5 min/u).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Audiobook · Unabridged/u).length).toBeGreaterThan(0);
  });

  it('reads the whole of what it is about where the library keeps only its first lines', async () => {
    serve([], { ...A_BOOK, overview: 'It is a truth universally...' }, null, [], [], {
      source: 'audible',
      openLibraryId: null,
      overview:
        '<p>It is a truth universally acknowledged, that a single man must be in want of a wife.</p>',
      subjects: [],
      firstPublished: null,
      pages: null,
      publishers: [],
      languages: [],
      editions: null,
      rating: null,
      readers: null,
      author: null,
      byAuthor: [],
      alike: [],
    });
    open();

    expect(
      await screen.findByText(
        'It is a truth universally acknowledged, that a single man must be in want of a wife.',
      ),
    ).toBeInTheDocument();
  });

  it('tells of the author and their rating from Audible, saying the details came from there', async () => {
    serve([], A_BOOK, null, [], [], {
      source: 'audible',
      openLibraryId: null,
      overview: null,
      subjects: [],
      firstPublished: null,
      pages: null,
      publishers: [],
      languages: [],
      editions: null,
      rating: { average: 4.7, count: 2777 },
      readers: null,
      author: {
        name: 'Jane Austen',
        bio: 'Jane Austen wrote novels.',
        photoUrl: null,
        born: null,
        died: null,
        workCount: null,
      },
      byAuthor: [],
      alike: [],
    });
    open();

    expect(await screen.findByText('Jane Austen wrote novels.')).toBeInTheDocument();
    expect(screen.getByText('4.7 out of 5')).toBeInTheDocument();
    expect(screen.getByText('Details from Audible')).toBeInTheDocument();
  });

  it('says a book that is only heard is an audiobook, with nothing to read', async () => {
    serve([], { ...A_BOOK, layout: 'audio', hasText: false, hasAudio: true });
    open();

    expect((await screen.findAllByText('Audiobook · 1813')).length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: 'Read' })).toBeDisabled();
  });

  it('offers to listen to a book that is only heard, in place of reading it', async () => {
    const onListen = vi.fn<(detail: BookDetail) => void>();

    serve([], { ...A_BOOK, layout: 'audio', hasText: false, hasAudio: true });
    open({ onListen });

    await userEvent.click(await screen.findByRole('button', { name: 'Listen' }));

    expect(onListen.mock.calls[0]?.[0].book.id).toBe(BOOK_ID);
    expect(screen.queryByRole('button', { name: 'Read' })).not.toBeInTheDocument();
  });

  it('offers to carry on listening where somebody left off, or to listen again', async () => {
    const place = {
      bookId: BOOK_ID,
      chapterId: '6f4e0c1a-8b0b-4c55-9d7d-6a6a7f0c00cc',
      positionSeconds: 30,
      isFinished: false,
      updatedAt: '2026-09-18T00:00:00.000Z',
    };

    serve([], { ...A_BOOK, layout: 'audio', hasText: false, hasAudio: true }, place);
    open({ onListen: vi.fn() });

    expect(await screen.findByRole('button', { name: 'Continue listening' })).toBeInTheDocument();
  });

  it('offers listening beside reading, for a book that can be both', async () => {
    const onListen = vi.fn();

    serve([], { ...A_BOOK, hasText: true, hasAudio: true });
    open({ onListen });

    await vi.waitFor(
      () => {
        expect(screen.getByRole('button', { name: 'Read' })).toBeEnabled();
      },
      { timeout: 5_000 },
    );

    const [listen] = await screen.findAllByRole('button', { name: 'Listen' });

    await userEvent.click(listen ?? document.body);

    expect(onListen).toHaveBeenCalled();
  });

  it('offers no listening where nothing is there to hear it with', async () => {
    serve([], { ...A_BOOK, hasText: true, hasAudio: true });
    open();

    expect(await screen.findByRole('button', { name: 'Read' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Listen' })).not.toBeInTheDocument();
  });

  it('says a book that can be read and heard is both', async () => {
    serve([], { ...A_BOOK, hasText: true, hasAudio: true });
    open();

    expect((await screen.findAllByText('Ebook and audiobook · 1813')).length).toBeGreaterThan(0);
  });

  it('offers to download an audiobook to listen to offline', async () => {
    installATestClient({ listeningFiles: aFakeListeningFiles().files });
    forgetTheKeptListening();
    serve([], { ...A_BOOK, layout: 'audio', hasText: false, hasAudio: true });
    open();

    await userEvent.click(await screen.findByRole('button', { name: 'Download' }));

    await waitFor(() => {
      expect(theKeptListening().shelf().kept[0]?.id).toBe(BOOK_ID);
    });
  });

  it('offers no download of a book with nothing to hear', async () => {
    open();

    await screen.findByRole('heading', { name: 'Pride and Prejudice' });

    expect(screen.queryByRole('button', { name: 'Download' })).not.toBeInTheDocument();
  });

  it('offers to start a book nobody has opened', async () => {
    const { onRead } = open();

    await userEvent.click(await screen.findByRole('button', { name: 'Read' }));

    expect(onRead).toHaveBeenCalledWith(A_BOOK);
  });

  it('offers to carry on with a book somebody is partway through, saying how far', async () => {
    serve([
      {
        book: A_BOOK,
        chapterId: '6f4e0c1a-8b0b-4c55-9d7d-6a6a7f0c0002',
        chapterTitle: 'Pride and Prejudice',
        pageNumber: null,
        pageCount: null,
        fraction: 0.34,
        isFinished: false,
        updatedAt: '2026-09-18T00:00:00.000Z',
      },
    ]);

    open();

    expect(await screen.findByRole('button', { name: 'Continue reading' })).toBeInTheDocument();
    expect(screen.getByText('34% read')).toBeInTheDocument();
  });

  it('keeps the book, and shares it', async () => {
    const { onToggleKept, onShare } = open();

    await screen.findByRole('heading', { name: 'Pride and Prejudice' });
    await userEvent.click(screen.getByRole('button', { name: /Add to favourites/ }));
    await userEvent.click(screen.getByRole('button', { name: /Share/ }));

    expect(onToggleKept).toHaveBeenCalledWith(A_BOOK);
    expect(onShare).toHaveBeenCalledWith(A_BOOK);
  });

  it('says a kept book can stop being kept', async () => {
    open({ isKept: true });

    expect(
      await screen.findByRole('button', { name: /Remove from favourites/ }),
    ).toBeInTheDocument();
  });

  it('shows nothing while no book is chosen', () => {
    open({ bookId: null });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(BookDialog.displayName).toBe('BookDialog');
  });

  it('lists the chapters, how many pages each runs to and how much is read, and opens the one chosen', async () => {
    const chapter = (id: string, number: number, title: string): BookChapter => ({
      id,
      bookId: BOOK_ID,
      number,
      title,
      format: 'cbz',
      pageCount: 10,
      addedAt: '2026-09-18T00:00:00.000Z',
    });

    serve(
      [],
      A_BOOK,
      null,
      [
        chapter(`${BOOK_ID.slice(0, -2)}11`, 1, 'One'),
        chapter(`${BOOK_ID.slice(0, -2)}12`, 2, 'Two'),
      ],
      [
        {
          bookId: BOOK_ID,
          chapterId: `${BOOK_ID.slice(0, -2)}11`,
          pageNumber: null,
          fraction: null,
          isFinished: true,
          updatedAt: '2026-09-18T00:00:00.000Z',
        },
      ],
    );

    const { onReadChapter } = open();
    const list = await screen.findByRole('list', { name: 'Chapters' });

    expect(within(list).getAllByText('10 pages')).toHaveLength(2);
    expect(await within(list).findByRole('img', { name: 'Read' })).toBeInTheDocument();

    await userEvent.click(within(list).getByRole('button', { name: 'Read Two' }));

    expect(onReadChapter).toHaveBeenCalledWith(A_BOOK, `${BOOK_ID.slice(0, -2)}12`);
  });

  it('draws the cover the shape of a book for a book there is to read', async () => {
    open({ onListen: vi.fn() });

    expect(await theCover()).toHaveClass('aspect-[2/3]');
  });

  it('draws the cover square for a book that is only heard, in a library of square covers', async () => {
    serve([], { ...A_BOOK, layout: 'audio', hasText: false, hasAudio: true });
    open({ onListen: vi.fn() });

    const cover = await theCover();

    expect(cover).toHaveClass('aspect-square');
    expect(cover).not.toHaveClass('aspect-[2/3]');
    expect(heardShape).toHaveBeenCalledWith([
      expect.objectContaining({ id: BOOK_ID, libraryId: A_BOOK.libraryId }),
    ]);
  });

  it('draws the cover the shape of a book for one only heard, where its library says its covers are', async () => {
    heardShape.mockReturnValue('poster');
    serve([], { ...A_BOOK, layout: 'audio', hasText: false, hasAudio: true });
    open({ onListen: vi.fn() });

    expect(await theCover()).toHaveClass('aspect-[2/3]');
  });

  it('draws the cover the shape of a book where nothing is there to hear it with', async () => {
    serve([], { ...A_BOOK, layout: 'audio', hasText: false, hasAudio: true });
    open();

    expect(await theCover()).toHaveClass('aspect-[2/3]');
  });
});
