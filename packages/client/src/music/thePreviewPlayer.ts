import { createPreviewPlayer } from '@ValenceClient/music/createPreviewPlayer';
import { theMusicPlayer } from '@ValenceClient/music/theMusicPlayer';
import { theAudiobookPlayer } from '@ValenceClient/books/theAudiobookPlayer';
import { platformInUse } from '@ValenceClient/platform/installPlatform';
import type { PreviewPlayer } from '@ValenceClient/music/createPreviewPlayer';

let made: PreviewPlayer | null | undefined = undefined;

/**
 * The one preview player for the whole client, playing through the audio the host hands over for
 * previews and pausing the client's music or audiobook for them.
 *
 * @returns The player, or nothing on a host that cannot play previews.
 */
const thePreviewPlayer = (): PreviewPlayer | null => {
  if (made !== undefined) {
    return made;
  }

  const audio = platformInUse().previewAudio?.() ?? null;

  made =
    audio === null
      ? null
      : createPreviewPlayer(audio, () => {
          const book = theAudiobookPlayer();

          return [theMusicPlayer(), { ...book, resume: book.play }];
        });

  return made;
};

/**
 * Lets go of the preview player, so the next one is made afresh, as a test needs.
 */
const forgetThePreviewPlayer = (): void => {
  made?.stop();
  made = undefined;
};

export { forgetThePreviewPlayer, thePreviewPlayer };
