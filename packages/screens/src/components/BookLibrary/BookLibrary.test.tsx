import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { anAudiobook } from '@ValenceClient/testing/anAudiobook';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { answerMusicRequests } from '@ValenceScreens/testing/answerMusicRequests';
import { aBookArrangement } from '@ValenceScreens/testing/aBookArrangement';
import type { BookArrangement } from '@ValenceScreens/books/BookArrangement';
import { BookLibrary } from './BookLibrary';
import type { Book } from '@ValenceContracts/schemas/Book';
import type * as FetchBooks from '@ValenceClient/books/fetchBooks';

const LIBRARY = '2b6f0cc9-04f0-4f26-9f1a-1d5b2ea92d9f';

const fetchBooksMock = vi.hoisted(() => vi.fn());

vi.mock('@ValenceClient/books/fetchBooks', async (importOriginal) => ({
  ...(await importOriginal<typeof FetchBooks>()),
  fetchBooks: fetchBooksMock,
}));

/**
 * An audiobook in the library, in a series where it says so.
 *
 * @param at - Which, to tell their ids apart.
 * @param title - What it is called.
 * @param series - The series it is in, and its place.
 * @returns The book.
 */
const aBook = (
  at: number,
  title: string,
  series: { name: string; position: number | null } | null = null,
): Book => ({
  ...anAudiobook().book,
  id: `6f4e0c1a-8b0b-4c55-9d7d-6a6a7f0c0b${at.toString().padStart(2, '0')}`,
  title,
  series,
});

const BOOKS = [
  aBook(1, 'Golden Son', { name: 'Red Rising', position: 2 }),
  aBook(2, 'Red Rising', { name: 'Red Rising', position: 1 }),
  aBook(3, 'Dune', { name: 'Dune', position: 1 }),
  aBook(4, 'Emma'),
];

/**
 * Serves the library's books to the page.
 *
 * @param books - What the library holds.
 */
const serve = (books: readonly Book[]) => {
  fetchBooksMock.mockReset().mockResolvedValue(books);
  vi.stubGlobal('fetch', answerMusicRequests());
};

/**
 * Draws the library of audiobooks.
 *
 * @param arrangement - How the page arranges its books.
 * @param onOpen - Told which book was chosen.
 */
const draw = (arrangement: BookArrangement = aBookArrangement(), onOpen = vi.fn()) =>
  renderInAnAddress(
    <BookLibrary
      libraryId={LIBRARY}
      title="Audiobooks"
      keeps="heard"
      arrangement={arrangement}
      onOpen={onOpen}
    />,
  );

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('BookLibrary', () => {
  it('draws no row of series where none of its books is in a series', async () => {
    serve([aBook(4, 'Emma')]);
    draw();

    await screen.findByText('Emma');

    expect(screen.queryByText('Series')).not.toBeInTheDocument();
  });

  it('sets a row of its series above every book', async () => {
    serve(BOOKS);
    draw();

    const row = (await screen.findByText('Series')).closest('section');

    expect(row).not.toBeNull();
    expect(within(row ?? document.body).getByText('Dune')).toBeInTheDocument();
    expect(within(row ?? document.body).getByRole('img', { name: '2 books' })).toBeInTheDocument();
    expect(within(row ?? document.body).queryByText('Emma')).not.toBeInTheDocument();
    expect(within(screen.getByLabelText('All books')).getByText('Emma')).toBeInTheDocument();
  });

  it('opens a series onto its books in order', async () => {
    serve(BOOKS);
    draw();

    const row = (await screen.findByText('Series')).closest('section');

    await userEvent.click(within(row ?? document.body).getByRole('button', { name: /Red Rising/ }));

    const dialog = await screen.findByRole('dialog');
    const titles = within(dialog)
      .getAllByRole('img', { name: /Red Rising, book/ })
      .map((badge) => badge.getAttribute('aria-label'));

    expect(titles).toEqual(['Red Rising, book 1', 'Red Rising, book 2']);
  });

  it('shows a series whole where any one of its books passes the filters', async () => {
    serve([
      { ...aBook(1, 'Golden Son', { name: 'Red Rising', position: 2 }), genres: ['Fantasy'] },
      { ...aBook(2, 'Red Rising', { name: 'Red Rising', position: 1 }), genres: ['Science'] },
      { ...aBook(3, 'Dune', { name: 'Dune', position: 1 }), genres: ['Science'] },
    ]);
    draw(aBookArrangement({ chosen: new Set(['genre:Fantasy']) }));

    const row = (await screen.findByText('Series')).closest('section');

    expect(within(row ?? document.body).getByRole('img', { name: '2 books' })).toBeInTheDocument();
    expect(within(row ?? document.body).queryByText('Dune')).not.toBeInTheDocument();
  });

  it('puts the books in the order chosen', async () => {
    serve([
      { ...aBook(1, 'Alpha'), authors: ['Zed'] },
      { ...aBook(2, 'Beta'), authors: ['Amy'] },
    ]);
    draw(aBookArrangement({ sort: 'author' }));

    const grid = await screen.findByLabelText('All books');
    const order = within(grid)
      .getAllByText(/^(Alpha|Beta)$/)
      .map((title) => title.textContent);

    expect(order).toEqual(['Beta', 'Alpha']);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(BookLibrary.displayName).toBe('BookLibrary');
  });
});
