import { useCallback, useEffect, useRef, useState } from "react";
import { bookAudioUrl } from "@ValenceClient/books/fetchListening";
import { theAudiobookPlayer } from "@ValenceClient/books/theAudiobookPlayer";
import { theMusicPlayer } from "@ValenceClient/music/theMusicPlayer";
import { theBrowsersListeningAudio } from "@ValenceScreens/listening/theBrowsersListeningAudio";
import type { AudiobookTrack } from "@ValenceClient/books/createAudiobookPlayer";

type TrackPreview = {
  playing: string | null;
  play: (key: string, bookSeconds: number) => void;
  stop: () => void;
};

/**
 * Plays an audiobook from any moment to check what is there, apart from the player everybody listens
 * with, so nobody's place in the book moves. Music or a book already playing is paused first, and
 * the preview stops when whatever asked for it goes away.
 *
 * @param bookId - The book.
 * @param tracks - Its tracks, in order.
 * @returns Which moment is playing, by the key it was started with, and ways to start and stop.
 */
const useTrackPreview = (bookId: string, tracks: readonly AudiobookTrack[]): TrackPreview => {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);

  const stop = useCallback(() => {
    audio.current?.pause();
    audio.current?.removeAttribute("src");
    audio.current = null;
    setPlaying(null);
  }, []);

  useEffect(
    () => () => {
      audio.current?.pause();
      audio.current?.removeAttribute("src");
      audio.current = null;
    },
    [],
  );

  const play = (key: string, bookSeconds: number) => {
    stop();

    let starts = 0;

    for (const [at, track] of tracks.entries()) {
      if (bookSeconds < starts + track.durationSeconds || at === tracks.length - 1) {
        const element = theBrowsersListeningAudio();
        const from = Math.max(bookSeconds - starts, 0);

        for (const player of [theAudiobookPlayer(), theMusicPlayer()]) {
          if (player.read().isPlaying) {
            player.pause();
          }
        }

        const settle = () => {
          if (audio.current === element) {
            stop();
          }
        };

        element.addEventListener(
          "loadedmetadata",
          () => {
            element.currentTime = from;
          },
          { once: true },
        );
        element.addEventListener("ended", settle);
        element.addEventListener("error", settle);
        element.src = bookAudioUrl(bookId, track.id);
        audio.current = element;
        setPlaying(key);
        element.play().catch(settle);

        return;
      }

      starts += track.durationSeconds;
    }
  };

  return { playing, play, stop };
};

export type { TrackPreview };

export { useTrackPreview };
