import { useSyncExternalStore } from 'react';
import { thePreviewPlayer } from '@ValenceClient/music/thePreviewPlayer';
import { useLookedUpPicture } from '@ValenceClient/music/useLookedUpPicture';
import type { PreviewState } from '@ValenceClient/music/createPreviewPlayer';

const STILL: PreviewState = { src: null, isPlaying: false, positionSeconds: 0, durationSeconds: 0 };

const IGNORED = () => () => undefined;

const NAMED = /\/api\/music\/catalogue\/named-previews\?/u;

/**
 * A song's preview: whether this client can play it, whether it is the one playing, how far through
 * it is, and a way to start or stop it. A preview the server finds by the song's name is offered
 * only once the server has found it, asked after as a looked-up picture is.
 *
 * @param src - Where the preview plays from, or nothing where the song has none.
 * @returns How the preview stands, and a way to start or stop it.
 */
const usePreview = (
  src: string | null,
): { isAvailable: boolean; isPlaying: boolean; progress: number; toggle: () => void } => {
  const player = thePreviewPlayer();
  const isNamed = src !== null && NAMED.test(src);
  const ready = useLookedUpPicture(isNamed && player !== null ? src : null, {
    isPictureWanted: false,
  });
  const state = useSyncExternalStore(
    player?.subscribe ?? IGNORED,
    player?.read ?? (() => STILL),
    () => STILL,
  );
  const isThis = src !== null && state.src === src;

  return {
    isAvailable: player !== null && src !== null && (!isNamed || ready.src !== null),
    isPlaying: isThis,
    progress:
      isThis && state.durationSeconds > 0
        ? Math.min(state.positionSeconds / state.durationSeconds, 1)
        : 0,
    toggle: () => {
      if (src !== null) {
        player?.toggle(src);
      }
    },
  };
};

export { usePreview };
