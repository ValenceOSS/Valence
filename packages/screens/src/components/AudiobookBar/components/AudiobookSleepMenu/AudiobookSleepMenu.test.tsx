import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { tracksOf } from '@ValenceClient/books/tracksOf';
import { aFakeAudiobookPlayer } from '@ValenceClient/testing/aFakeAudiobookPlayer';
import { anAudiobook } from '@ValenceClient/testing/anAudiobook';
import { AudiobookSleepMenu } from './AudiobookSleepMenu';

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
    <AudiobookSleepMenu state={fake.player.read()} player={fake.player} />,
  );

  fake.player.subscribe(() => {
    rerender(<AudiobookSleepMenu state={fake.player.read()} player={fake.player} />);
  });

  return fake;
};

describe('AudiobookSleepMenu', () => {
  it('falls asleep after some minutes, saying how long is left', async () => {
    const { player } = opened();

    await userEvent.click(screen.getByRole('button', { name: 'Sleep timer' }));
    await userEvent.click(await screen.findByRole('menuitemradio', { name: /In 15 minutes/ }));

    expect(player.read().sleep.kind).toBe('after');
    expect(screen.getByText(/^\d+ min$/u)).toBeInTheDocument();
  });

  it('falls asleep at the end of the chapter, and wakes again', async () => {
    const { player } = opened();
    const user = userEvent.setup({ pointerEventsCheck: 0 });

    await user.click(screen.getByRole('button', { name: 'Sleep timer' }));
    await user.click(
      await screen.findByRole('menuitemradio', { name: /At the end of this chapter/ }),
    );

    expect(screen.getByText('End of chapter')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Sleep timer' }));
    await user.click(await screen.findByRole('menuitemradio', { name: 'Off' }));

    expect(player.read().sleep).toEqual({ kind: 'off' });
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AudiobookSleepMenu.displayName).toBe('AudiobookSleepMenu');
  });
});
