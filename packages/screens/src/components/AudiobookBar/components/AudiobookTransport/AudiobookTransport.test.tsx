import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { tracksOf } from '@ValenceClient/books/tracksOf';
import { aFakeAudiobookPlayer } from '@ValenceClient/testing/aFakeAudiobookPlayer';
import { anAudiobook } from '@ValenceClient/testing/anAudiobook';
import { AudiobookTransport } from './AudiobookTransport';

/**
 * Draws the controls over a player that has the book open, drawing again as the player changes.
 *
 * @returns The player and its audio.
 */
const opened = () => {
  const fake = aFakeAudiobookPlayer();
  const { book, chapters } = anAudiobook();

  fake.player.open(book, tracksOf(chapters), null);
  fake.audio.fire('loadedmetadata');

  const { rerender } = render(
    <AudiobookTransport state={fake.player.read()} player={fake.player} />,
  );

  fake.player.subscribe(() => {
    rerender(<AudiobookTransport state={fake.player.read()} player={fake.player} />);
  });

  return fake;
};

describe('AudiobookTransport', () => {
  it('goes to the chapter after, and back', async () => {
    const { player } = opened();

    expect(screen.getByRole('button', { name: 'Previous chapter' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Next chapter' }));

    expect(player.read().bookPositionSeconds).toBe(600);

    await userEvent.click(screen.getByRole('button', { name: 'Previous chapter' }));

    expect(player.read().bookPositionSeconds).toBe(0);
  });

  it('skips back and on, and plays and pauses', async () => {
    const { player, audio } = opened();

    await userEvent.click(screen.getByRole('button', { name: 'Skip forward 30 seconds' }));

    expect(player.read().bookPositionSeconds).toBe(30);

    await userEvent.click(screen.getByRole('button', { name: 'Back 15 seconds' }));

    expect(player.read().bookPositionSeconds).toBe(15);

    await userEvent.click(screen.getByRole('button', { name: 'Play' }));

    act(() => {
      audio.fire('playing');
    });

    await userEvent.click(screen.getByRole('button', { name: 'Pause' }));

    expect(audio.pause).toHaveBeenCalled();
  });

  it('says how far through the book it is, and how long is left', () => {
    opened();

    expect(screen.getByRole('slider', { name: 'Where the book is up to' })).toBeInTheDocument();
    expect(screen.getByText('0:00')).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AudiobookTransport.displayName).toBe('AudiobookTransport');
  });
});
