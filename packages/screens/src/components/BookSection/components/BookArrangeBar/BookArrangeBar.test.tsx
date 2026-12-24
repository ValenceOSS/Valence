import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { anAudiobook } from '@ValenceClient/testing/anAudiobook';
import { aBookArrangement } from '@ValenceScreens/testing/aBookArrangement';
import type { Book } from '@ValenceContracts/schemas/Book';
import { BookArrangeBar } from './BookArrangeBar';

const BOOKS: Book[] = [
  { ...anAudiobook().book, id: '6f4e0c1a-8b0b-4c55-9d7d-6a6a7f0c0b01', genres: ['Fantasy'] },
  { ...anAudiobook().book, id: '6f4e0c1a-8b0b-4c55-9d7d-6a6a7f0c0b02', genres: ['Science'] },
];

/**
 * Draws the bar over two books of different genres.
 *
 * @param onArrange - Told how somebody wants the books arranged.
 * @param keeps - Whether these are books to read or to hear.
 */
const draw = (onArrange = vi.fn(), keeps: 'read' | 'heard' = 'read') =>
  render(
    <BookArrangeBar
      name="Books"
      books={BOOKS}
      keeps={keeps}
      arrangement={aBookArrangement()}
      onArrange={onArrange}
    />,
  );

describe('BookArrangeBar', () => {
  it('offers the filters the books have', async () => {
    const onArrange = vi.fn();

    draw(onArrange);

    await userEvent.click(screen.getByRole('button', { name: /Genre/ }));
    await userEvent.click(await screen.findByRole('menuitemcheckbox', { name: 'Fantasy' }));

    expect(onArrange).toHaveBeenCalledWith(
      expect.objectContaining({ chosen: new Set(['genre:Fantasy']) }),
    );
  });

  it('puts them in another order', async () => {
    const onArrange = vi.fn();

    draw(onArrange);

    await userEvent.click(screen.getByRole('button', { name: 'Title' }));
    await userEvent.click(await screen.findByRole('menuitemradio', { name: 'Recently added' }));

    expect(onArrange).toHaveBeenCalledWith(expect.objectContaining({ sort: 'added' }));
  });

  it('shows only the books at one stage, named for books heard', async () => {
    const onArrange = vi.fn();

    draw(onArrange, 'heard');

    await userEvent.click(screen.getByRole('button', { name: 'Title' }));
    await userEvent.click(await screen.findByRole('menuitemradio', { name: 'Finished' }));

    expect(onArrange).toHaveBeenCalledWith(expect.objectContaining({ status: 'finished' }));
  });

  it('draws the covers at another size', async () => {
    const onArrange = vi.fn();

    draw(onArrange);

    await userEvent.click(screen.getByRole('button', { name: /Large cards/ }));

    expect(onArrange).toHaveBeenCalledWith(expect.objectContaining({ size: 'large' }));
  });

  it('sets a display name so devtools can identify it', () => {
    expect(BookArrangeBar.displayName).toBe('BookArrangeBar');
  });
});
