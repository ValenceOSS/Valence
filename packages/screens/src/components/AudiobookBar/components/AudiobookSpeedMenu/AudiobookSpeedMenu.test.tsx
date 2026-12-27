import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { tracksOf } from '@ValenceClient/books/tracksOf';
import { aFakeAudiobookPlayer } from '@ValenceClient/testing/aFakeAudiobookPlayer';
import { anAudiobook } from '@ValenceClient/testing/anAudiobook';
import { AudiobookSpeedMenu } from './AudiobookSpeedMenu';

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
    <AudiobookSpeedMenu state={fake.player.read()} player={fake.player} />,
  );

  fake.player.subscribe(() => {
    rerender(<AudiobookSpeedMenu state={fake.player.read()} player={fake.player} />);
  });

  return fake;
};

describe('AudiobookSpeedMenu', () => {
  it('says the speed, and plays faster as chosen', async () => {
    const { player } = opened();

    expect(screen.getByText('1×')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Speed' }));
    await userEvent.click(await screen.findByRole('menuitemradio', { name: /1\.5×/ }));

    expect(player.read().speed).toBe(1.5);
    expect(screen.getByRole('button', { name: 'Speed' })).toHaveTextContent('1.5×');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AudiobookSpeedMenu.displayName).toBe('AudiobookSpeedMenu');
  });
});
