import { saying } from '@ValenceI18n/saying';
import type { IAudioMetadata } from 'music-metadata';
import { SoundlessFileError } from './SoundlessFileError';

/**
 * Checks that a file's audio can be listened to, saying plainly what is missing where it cannot.
 *
 * @param meta - What the file's format says.
 * @returns How long it lasts, in seconds.
 */
const soundOf = (meta: IAudioMetadata): number => {
  if (meta.format.hasAudio === false || meta.format.codec === undefined) {
    throw new SoundlessFileError(saying('server.library.unreadable.noSound'));
  }

  const seconds = meta.format.duration ?? 0;

  if (seconds <= 0) {
    throw new SoundlessFileError(saying('server.library.unreadable.noLength'));
  }

  return seconds;
};

export { soundOf };
