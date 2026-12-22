import { useSyncExternalStore } from 'react';
import { playersReplaced } from '@ValenceClient/players/playersReplaced';
import { thePhonesMusicPlayer } from '@ValenceMobile/music/thePhonesMusicPlayer';
import type { MusicPlayer } from '@ValenceClient/music/createMusicPlayer';

/**
 * The phone's music player, read so that a screen drawing it is drawn again with the next one when
 * it is let go, as on changing profile, rather than keeping hold of the one first read.
 *
 * @returns The player.
 */
const useThePhonesMusicPlayer = (): MusicPlayer =>
  useSyncExternalStore(playersReplaced.subscribe, thePhonesMusicPlayer, thePhonesMusicPlayer);

export { useThePhonesMusicPlayer };
