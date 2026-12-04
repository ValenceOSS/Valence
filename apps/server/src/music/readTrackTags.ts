import { extname } from 'node:path';
import { saying } from '@ValenceI18n/saying';
import type { Said } from '@ValenceI18n/SaidSchema';
import { parseAudioFile } from './parseAudioFile';
import { tagsFromMetadata } from './tagsFromMetadata';
import type { TrackTags } from './TrackTags';

/**
 * Reads a track's tags straight out of its file: ID3, Vorbis comments, MP4 atoms, whatever it
 * carries. No probing through the media service is needed, since everything a music library is
 * built from is in the tags and the pictures and lyrics beside them.
 *
 * Where the file is not a track, it says why, in words an administrator can act on: what reading it
 * failed on, or that it holds no sound, sound in a format Valence cannot name, or sound with no
 * length. A file has no sound where none of the tracks it lists carries any, which is the only way
 * to tell a video's picture with no sound beside it, since the reader takes every MP4 for audio.
 * The kind of file is named as its extension names it, as a person would.
 *
 * @param path - The track.
 * @returns Its tags, or why the file could not be read as a track.
 */
const readTrackTags = async (path: string): Promise<TrackTags | Said> => {
  const read = await parseAudioFile(path, { duration: true }).then(
    (meta) => ({ meta, why: null }),
    (error: Error) => ({ meta: null, why: error.message }),
  );

  if (read.meta === null) {
    return saying('server.music.couldNotReadTrackBecause', { reason: read.why });
  }

  const { format } = read.meta;
  const hasSound =
    format.hasAudio !== false &&
    (format.trackInfo.length === 0 || format.trackInfo.some((track) => track.audio !== undefined));

  if (!hasSound) {
    return saying('server.music.couldNotReadTrackForItHasNoSound');
  }

  if (format.codec === undefined) {
    return saying('server.music.couldNotReadTrackForItsSoundIsUnknown', {
      container: extname(path).slice(1).toUpperCase() || (format.container ?? ''),
    });
  }

  if ((format.duration ?? 0) <= 0) {
    return saying('server.music.couldNotReadTrackForItHasNoLength');
  }

  return tagsFromMetadata(read.meta, path);
};

export { readTrackTags };
