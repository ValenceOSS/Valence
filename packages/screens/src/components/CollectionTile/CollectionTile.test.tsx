import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CollectionTile } from './CollectionTile';

const SAGA = {
  id: 'saga',
  name: 'Saga',
  description: null,
  isOrdered: true,
  hasOwnArtwork: false,
  isSmart: false,
  holds: ['film' as const, 'series' as const],
  rules: null,
  owner: null,
  isMine: false,
  isShared: false,
  entryCount: 3,
  coverMediaIds: [],
  updatedAt: '2026-10-02T00:00:00.000Z',
};

describe('CollectionTile', () => {
  it('says what the collection is called and how much is in it', () => {
    render(<CollectionTile collection={SAGA} onOpen={vi.fn()} />);

    expect(screen.getByRole('button', { name: /Saga/ })).toHaveTextContent('3 titles');
  });

  it('opens the collection when pressed', async () => {
    const onOpen = vi.fn();

    render(<CollectionTile collection={SAGA} onOpen={onOpen} />);
    await userEvent.click(screen.getByRole('button', { name: /Saga/ }));

    expect(onOpen).toHaveBeenCalled();
  });

  it('rings its cover, not its words, when the keyboard reaches it', () => {
    render(<CollectionTile collection={SAGA} onOpen={vi.fn()} />);

    const cover = screen.getByRole('img', { name: 'Saga' }).parentElement;

    expect(cover?.className).toContain('group-focus-visible/press:[outline:var(--focus-ring)]');
    expect(screen.getByRole('button', { name: /Saga/ }).className).toContain(
      'focus-visible:[outline:none]',
    );
  });
});
