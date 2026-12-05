import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { tracksOf } from '@ValenceClient/books/tracksOf';
import { aFakeAudiobookPlayer } from '@ValenceClient/testing/aFakeAudiobookPlayer';
import { anAudiobook } from '@ValenceClient/testing/anAudiobook';
import { AudiobookChapterList } from './AudiobookChapterList';

/**
 * Draws the part over a player that has the book open, drawing again as the player changes.
 *
 * @returns The player.
 */
const opened = () => {
  const fake = aFakeAudiobookPlayer();
  const { book, chapters } = anAudiobook();

  fake.player.open(book, tracksOf(chapters), null);
  fake.audio.fire('loadedmetadata');

  const { rerender } = render(
    <AudiobookChapterList state={fake.player.read()} player={fake.player} />,
  );

  fake.player.subscribe(() => {
    rerender(<AudiobookChapterList state={fake.player.read()} player={fake.player} />);
  });

  return fake;
};

describe('AudiobookChapterList', () => {
  it('lists every chapter and how long it lasts, the one playing marked, and goes to one', async () => {
    const { player } = opened();

    expect(screen.getByRole('list', { name: 'Chapters' }).querySelectorAll('li')).toHaveLength(3);
    expect(screen.getByRole('button', { name: /Part 1/ })).toHaveAttribute('aria-current', 'true');
    expect(screen.getByRole('button', { name: /The Institute/ })).toHaveTextContent('5:00');

    await userEvent.click(screen.getByRole('button', { name: /The Passage/ }));

    expect(player.read().bookPositionSeconds).toBe(900);
    expect(screen.getByRole('button', { name: /The Passage/ })).toHaveAttribute(
      'aria-current',
      'true',
    );
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AudiobookChapterList.displayName).toBe('AudiobookChapterList');
  });
});
