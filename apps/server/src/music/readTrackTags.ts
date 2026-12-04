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
 * length.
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

  if (format.hasAudio === false) {
    return saying('server.music.couldNotReadTrackForItHasNoSound');
  }

  if (format.codec === undefined) {
    return saying('server.music.couldNotReadTrackForItsSoundIsUnknown', {
      container: format.container ?? extname(path).slice(1).toUpperCase(),
    });
  }

  if ((format.duration ?? 0) <= 0) {
    return saying('server.music.couldNotReadTrackForItHasNoLength');
  }

  return tagsFromMetadata(read.meta, path);
};

export { readTrackTags };
