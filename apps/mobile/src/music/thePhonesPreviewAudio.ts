import { requireOptionalNativeModule } from 'expo';
import { speakerAudio } from '@ValenceMobile/audio/speakerAudio';
import type { PreviewAudio } from '@ValenceClient/music/PreviewAudio';
import type { NativeMusic } from '@ValenceMobile/music/NativeMusic.types';

/**
 * The phone's audio for song previews: a speaker of its own, so a preview never throws away the
 * song or the book that was loaded.
 *
 * @param speaker - The phone's speakers.
 * @returns The audio.
 */
const thePhonesPreviewAudio = (
  speaker: NativeMusic | null = requireOptionalNativeModule<NativeMusic>('ValenceMusic'),
): PreviewAudio => {
  if (speaker === null) {
    throw new Error('This build of Valence cannot play previews.');
  }

  return speakerAudio(speaker, 'preview');
};

export { thePhonesPreviewAudio };
