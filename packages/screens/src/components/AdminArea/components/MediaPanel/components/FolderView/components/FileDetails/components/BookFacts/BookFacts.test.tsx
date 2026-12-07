import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BookFacts } from './BookFacts';
import type { BookDetail } from '@ValenceContracts/schemas/Book';
import type * as FetchBooks from '@ValenceClient/books/fetchBooks';

const fetchBookMock = vi.hoisted(() => vi.fn());

vi.mock('@ValenceClient/books/fetchBooks', async () => ({
  ...(await vi.importActual<typeof FetchBooks>('@ValenceClient/books/fetchBooks')),
  fetchBook: fetchBookMock,
}));

const NOVEL: BookDetail = {
  book: {
    id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
    libraryId: '3f2504e0-4f89-41d3-9a0c-0305e82c3302',
    title: 'A Long Novel',
    layout: 'reflow',
    direction: 'leftToRight',
    year: 2018,
    overview: null,
    genres: null,
    authors: ['An Author'],
    rating: null,
    hasCover: false,
    chapterCount: 12,
    series: { name: 'A Series', position: 3 },
    narrators: null,
    addedAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  chapters: [],
};

const draw = (fileName = 'A Long Novel.epub') =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <BookFacts bookId={NOVEL.book.id} fileName={fileName} />
    </QueryClientProvider>,
  );

beforeEach(() => {
  fetchBookMock.mockReset();
  fetchBookMock.mockResolvedValue(NOVEL);
});

describe('BookFacts', () => {
  it('says what the book is: its author, series and place in it, year, format and chapters', async () => {
    draw();

    expect(await screen.findByText('Book')).toBeInTheDocument();
    expect(screen.getByText('An Author')).toBeInTheDocument();
    expect(screen.getByText('A Series, book 3')).toBeInTheDocument();
    expect(screen.getByText('2018')).toBeInTheDocument();
    expect(screen.getByText('EPUB')).toBeInTheDocument();
    expect(screen.getByText('12 chapters')).toBeInTheDocument();
  });

  it('heads an audiobook as one and names who reads it', async () => {
    fetchBookMock.mockResolvedValue({
      ...NOVEL,
      book: { ...NOVEL.book, layout: 'audio', narrators: ['A Reader'] },
    });
    draw('Part 01.mp3');

    expect(await screen.findByText('Audiobook')).toBeInTheDocument();
    expect(screen.getByText('A Reader')).toBeInTheDocument();
  });

  it('gives no format for a folder of parts', async () => {
    draw('');

    expect(await screen.findByText('Book')).toBeInTheDocument();
    expect(screen.queryByText('EPUB')).not.toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(BookFacts.displayName).toBe('BookFacts');
  });
});
