import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ReviewOne } from './ReviewOne';
import type { AudiobookMatch } from '@ValenceContracts/schemas/AudiobookMatch';
import type { Book } from '@ValenceContracts/schemas/Book';

const BOOK: Book = {
  id: '6f4e0c1a-8b0b-4c55-9d7d-6a6a7f0c0002',
  libraryId: '2b6f0cc9-04f0-4f26-9f1a-1d5b2ea92d9f',
  title: 'Long Way Home',
  layout: 'audio',
  direction: 'leftToRight',
  year: null,
  overview: null,
  genres: null,
  authors: ['Ada Writer'],
  rating: null,
  hasCover: false,
  chapterCount: 1,
  addedAt: '2026-09-18T00:00:00.000Z',
  updatedAt: '2026-09-18T00:00:00.000Z',
};

const MATCH: AudiobookMatch = {
  source: 'audible',
  id: 'B000000001',
  asin: 'B000000001',
  title: 'The Long Way Home',
  subtitle: null,
  authors: ['Ada Writer'],
  narrators: ['Sam Reader'],
  series: null,
  year: 2020,
  runtimeSeconds: 36_000,
  language: null,
  publisher: null,
  coverUrl: null,
  isAbridged: false,
};

describe('ReviewOne', () => {
  it('shows the audiobook, how far through the review it is, and matches the recording pressed', async () => {
    const onPick = vi.fn();

    render(
      <ReviewOne
        book={BOOK}
        at={3}
        of={34}
        candidates={[MATCH]}
        filesSeconds={36_000}
        files={[]}
        onPick={onPick}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'The Long Way Home' }));

    expect(screen.getByText('3 of 34')).toBeInTheDocument();
    expect(screen.getByText('Ada Writer · Your files last 10 h')).toBeInTheDocument();
    expect(screen.getByText('Which recording is it?')).toBeInTheDocument();
    expect(onPick).toHaveBeenCalledWith(MATCH);
  });

  it('says where its files are, so it can be told from another of the same name', () => {
    render(
      <ReviewOne
        book={BOOK}
        at={1}
        of={2}
        candidates={[MATCH]}
        filesSeconds={36_000}
        files={['Dennis E. Taylor/Bobiverse/We Are Legion.m4b']}
        onPick={vi.fn()}
      />,
    );

    expect(screen.getByText('Dennis E. Taylor/Bobiverse/We Are Legion.m4b')).toBeInTheDocument();
  });

  it('says so where nothing came close', () => {
    render(
      <ReviewOne
        book={BOOK}
        at={1}
        of={1}
        candidates={[]}
        filesSeconds={null}
        files={[]}
        onPick={vi.fn()}
      />,
    );

    expect(
      screen.getByText('Nothing was found for this one. Search for it, or skip it for now.'),
    ).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ReviewOne.displayName).toBe('ReviewOne');
  });
});
