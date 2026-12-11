import type { PreviewAudio } from '@ValenceClient/music/PreviewAudio';

let made: HTMLAudioElement | null = null;

/**
 * The browser's audio for song previews, apart from the music's own, made once and kept.
 *
 * @returns The audio.
 */
const theBrowserPreviewAudio = (): PreviewAudio => {
  made ??= new Audio();

  return made;
};

export { theBrowserPreviewAudio };
