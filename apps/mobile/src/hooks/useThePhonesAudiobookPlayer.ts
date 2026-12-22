import { useSyncExternalStore } from 'react';
import { playersReplaced } from '@ValenceClient/players/playersReplaced';
import { thePhonesAudiobookPlayer } from '@ValenceMobile/books/thePhonesAudiobookPlayer';
import type { AudiobookPlayer } from '@ValenceClient/books/createAudiobookPlayer';

/**
 * The phone's audiobook player, read so that a screen drawing it is drawn again with the next one
 * when it is let go, as on changing profile, rather than keeping hold of the one first read.
 *
 * @returns The player.
 */
const useThePhonesAudiobookPlayer = (): AudiobookPlayer =>
  useSyncExternalStore(
    playersReplaced.subscribe,
    thePhonesAudiobookPlayer,
    thePhonesAudiobookPlayer,
  );

export { useThePhonesAudiobookPlayer };
