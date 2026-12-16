import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { answerMusicRequests } from '@ValenceScreens/testing/answerMusicRequests';
import { BookGrid } from './BookGrid';
import type { Book } from '@ValenceContracts/schemas/Book';

const BOOK: Book = {
  id: '6f4e0c1a-8b0b-4c55-9d7d-6a6a7f0c0002',
  libraryId: '2b6f0cc9-04f0-4f26-9f1a-1d5b2ea92d9f',
  title: 'Long Way Home',
  layout: 'audio',
  direction: 'leftToRight',
  year: 2020,
  overview: null,
  genres: null,
  authors: ['Ada Writer'],
  rating: null,
  hasCover: true,
  chapterCount: 1,
  addedAt: '2026-09-18T00:00:00.000Z',
  updatedAt: '2026-09-18T00:00:00.000Z',
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('BookGrid', () => {
  it('opens the book chosen', async () => {
    const onOpen = vi.fn();

    renderInAnAddress(<BookGrid books={[BOOK]} label="Audiobooks" onOpen={onOpen} isHeard />);

    await userEvent.click(screen.getByRole('button', { name: /Long Way Home/ }));

    expect(onOpen).toHaveBeenCalledWith(BOOK);
  });

  it('shows an audiobook’s cover whole on its square card, rather than cropping a tall one', () => {
    const { container } = renderInAnAddress(
      <BookGrid books={[BOOK]} label="Audiobooks" onOpen={vi.fn()} isHeard />,
    );

    expect(container.querySelector('img.object-contain')).not.toBeNull();
  });

  it('draws audiobooks on tall cards where their library says its covers are a book’s', async () => {
    vi.stubGlobal(
      'fetch',
      answerMusicRequests({
        '/api/libraries': [
          {
            id: BOOK.libraryId,
            name: 'Audiobooks',
            kind: 'audiobooks',
            path: '/books',
            itemCount: 1,
            lastScannedAt: null,
            defaultAudioLanguage: null,
            filesAtOnce: null,
            coverShape: 'book',
          },
        ],
      }),
    );

    const { container } = renderInAnAddress(
      <BookGrid books={[BOOK]} label="Audiobooks" onOpen={vi.fn()} isHeard />,
    );

    await waitFor(() => {
      expect(container.querySelector('[class*="aspect-[2/3]"]')).not.toBeNull();
    });
    expect(container.querySelector('img.object-contain')).not.toBeNull();
  });

  it('fills a book’s tall card with its cover', () => {
    const { container } = renderInAnAddress(
      <BookGrid books={[BOOK]} label="Books" onOpen={vi.fn()} />,
    );

    expect(container.querySelector('img.object-contain')).toBeNull();
    expect(container.querySelector('img.object-cover')).not.toBeNull();
  });

  it('puts a book’s place in its series on its cover, naming the series in full', () => {
    renderInAnAddress(
      <BookGrid
        books={[{ ...BOOK, series: { name: 'Homeward', position: 2 } }]}
        label="Books"
        onOpen={vi.fn()}
      />,
    );

    expect(screen.getByText('#2')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Homeward, book 2' })).toBeInTheDocument();
  });

  it('puts no place on a book in no series', () => {
    renderInAnAddress(<BookGrid books={[BOOK]} label="Books" onOpen={vi.fn()} />);

    expect(screen.queryByText(/^#/)).not.toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(BookGrid.displayName).toBe('BookGrid');
  });
});
