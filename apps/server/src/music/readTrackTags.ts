import { soundOf } from "@ValenceServer/library/unreadable/soundOf";
import { parseAudioFile } from "@ValenceServer/music/parseAudioFile";
import { tagsFromMetadata } from "@ValenceServer/music/tagsFromMetadata";
import type { TrackTags } from "@ValenceServer/music/TrackTags";

/**
 * Reads a track's tags straight out of its file: ID3, Vorbis comments, MP4 atoms, whatever it
 * carries. No probing through the media service is needed, since everything a music library is
 * built from is in the tags and the pictures and lyrics beside them.
 *
 * @param path - The track.
 * @returns Its tags. Where the file cannot be read as audio, what reading it threw is thrown, so a
 *   scan can say why.
 */
const readTrackTags = async (path: string): Promise<TrackTags | null> => {
  const meta = await parseAudioFile(path, { duration: true });

  soundOf(meta);

  return tagsFromMetadata(meta, path);
};

export { readTrackTags };
