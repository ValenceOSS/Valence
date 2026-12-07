import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { aCatalogueTitle } from '@ValenceClient/testing/aCatalogueTitle';
import { BookAboutSections } from './BookAboutSections';
import type { BookAbout } from '@ValenceContracts/schemas/BookAbout';

const KNOWN: BookAbout = {
  source: 'hardcover',
  openLibraryId: null,
  overview: null,
  subjects: [],
  firstPublished: null,
  pages: null,
  publishers: [],
  languages: [],
  editions: null,
  rating: null,
  readers: null,
  author: {
    name: 'Ada Writer',
    bio: 'Ada writes.',
    photoUrl: null,
    born: '1970',
    died: null,
    workCount: 9,
  },
  byAuthor: [
    aCatalogueTitle({ kind: 'book', id: 'hardcover:8', title: 'Another Road', year: 2021 }),
    aCatalogueTitle({
      kind: 'book',
      id: '12',
      title: 'Held Already',
      standing: { status: 'library', mediaId: 'book-12', requestId: null, requestState: null },
    }),
  ],
  alike: [aCatalogueTitle({ kind: 'book', id: 'asin:B9', title: 'Somebody Else’s Book' })],
};

describe('BookAboutSections', () => {
  it('says who wrote a book, their other books, books like it and where that came from', () => {
    render(<BookAboutSections known={KNOWN} author={null} onOpenBook={vi.fn()} onAsk={vi.fn()} />);

    expect(screen.getByRole('heading', { name: 'About the author' })).toBeInTheDocument();
    expect(screen.getByText('Ada writes.')).toBeInTheDocument();
    expect(screen.getByText('More by Ada Writer')).toBeInTheDocument();
    expect(screen.getByText('Books like this')).toBeInTheDocument();
    expect(screen.getByText('Details from Hardcover')).toBeInTheDocument();
  });

  it('opens a book the library holds, and asks about any other', async () => {
    const onOpenBook = vi.fn();
    const onAsk = vi.fn();

    render(<BookAboutSections known={KNOWN} author={null} onOpenBook={onOpenBook} onAsk={onAsk} />);

    await userEvent.click(screen.getByText('Held Already'));
    await userEvent.click(screen.getByText('Another Road'));

    expect(onOpenBook).toHaveBeenCalledWith('book-12');
    expect(onAsk).toHaveBeenCalledWith('book:hardcover:8');
  });

  it('shows only what the library holds to whoever may not ask, and names the author the book gives', () => {
    render(
      <BookAboutSections
        known={{ ...KNOWN, author: null }}
        author="A. Writer"
        onOpenBook={vi.fn()}
      />,
    );

    const row = screen.getByText('More by A. Writer').closest('section') ?? document.body;

    expect(within(row).getByText('Held Already')).toBeInTheDocument();
    expect(screen.queryByText('Another Road')).not.toBeInTheDocument();
    expect(screen.queryByText('Books like this')).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'About the author' })).not.toBeInTheDocument();
  });
});
