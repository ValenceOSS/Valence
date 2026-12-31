import { useEffect, useSyncExternalStore } from "react";
import { theAudiobookPlayer } from "@ValenceClient/books/theAudiobookPlayer";
import type { AudiobookPlayer } from "@ValenceClient/books/createAudiobookPlayer";
import { theMusicPlayer } from "@ValenceClient/music/theMusicPlayer";
import { isAudiobookInFront } from "@ValenceScreens/listening/isAudiobookInFront";
import { setFrontPlayer, useFrontPlayer } from "@ValenceScreens/listening/frontPlayer";

/**
 * Whether the audiobook's bar, rather than the music's, is the one at the foot of the page — the one
 * started last, so long as it has something to show. Whichever starts playing comes to the front.
 *
 * @param book - The audiobook player, the app's own unless another is given.
 * @returns Whether the audiobook is in front.
 */
const useAudiobookInFront = (book: AudiobookPlayer = theAudiobookPlayer()): boolean => {
  const music = theMusicPlayer();
  const hasBook = useSyncExternalStore(
    book.subscribe,
    () => book.read().book !== null,
    () => false,
  );
  const isBookPlaying = useSyncExternalStore(
    book.subscribe,
    () => book.read().isPlaying,
    () => false,
  );
  const isMusicIdle = useSyncExternalStore(
    music.subscribe,
    () => {
      const { current, live, episode, remote } = music.read();

      return current === null && live === null && episode === null && remote === null;
    },
    () => true,
  );
  const isMusicPlaying = useSyncExternalStore(
    music.subscribe,
    () => music.read().isPlaying,
    () => false,
  );

  useEffect(() => {
    if (isBookPlaying) {
      setFrontPlayer("audiobook");
    }
  }, [isBookPlaying]);

  useEffect(() => {
    if (isMusicPlaying) {
      setFrontPlayer("music");
    }
  }, [isMusicPlaying]);

  return isAudiobookInFront(hasBook, isMusicIdle, useFrontPlayer());
};

export { useAudiobookInFront };
