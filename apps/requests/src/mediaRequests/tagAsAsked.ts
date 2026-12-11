import { extname } from 'node:path';
import { parseFile, updateFile } from 'music-metadata/node';
import { z } from 'zod';
import { readJson } from '@ValenceCore/functions/readJson';
import type { IAudioMetadata, TagPatch } from 'music-metadata';
import type { AskedTags } from '@ValenceRequests/mediaRequests/AskedTags';

const ORIGINAL = 'VALENCE_ORIGINAL';

const ORIGINAL_KEYS: Readonly<Record<string, string>> = {
  mp3: `TXXX:${ORIGINAL}`,
  aac: `TXXX:${ORIGINAL}`,
  wav: `TXXX:${ORIGINAL}`,
  flac: ORIGINAL,
  ogg: ORIGINAL,
  oga: ORIGINAL,
  opus: ORIGINAL,
  ape: ORIGINAL,
  wv: ORIGINAL,
  wma: ORIGINAL,
  m4a: `----:com.apple.iTunes:${ORIGINAL}`,
  alac: `----:com.apple.iTunes:${ORIGINAL}`,
};

const OriginalSchema = z.record(z.string(), z.union([z.string(), z.number()]));

type Original = z.infer<typeof OriginalSchema>;

/**
 * What a file kept of its tags before Valence first changed them, where it has been tagged before.
 *
 * @param meta - The file's metadata.
 * @returns Each field's first value, by its name; empty where Valence never tagged it.
 */
const keptOriginalOf = (meta: IAudioMetadata): Original => {
  for (const tags of Object.values(meta.native)) {
    for (const tag of tags) {
      if (tag.id.split(':').at(-1)?.toUpperCase() === ORIGINAL && typeof tag.value === 'string') {
        const read = OriginalSchema.safeParse(readJson(tag.value));

        return read.success ? read.data : {};
      }
    }
  }

  return {};
};

/**
 * Tags a track filed for a request as what was asked for, the way Aurral does: the album it was
 * asked as, its artist and date, its MusicBrainz release group, and for a song its recording and
 * its place on the album. Nothing else is touched, so the file keeps its genres, lyrics, loudness,
 * cover and the rest. A release from another release group is taken off, since a media server
 * splits an album by it. What each changed field said before is kept in the file, in a
 * `VALENCE_ORIGINAL` tag, the first time only, so tagging it again never loses where it came from.
 *
 * The file is written through a copy renamed into place, so a download that keeps seeding the file
 * it was linked from is not changed. A file in a format whose tags cannot be written, or that
 * cannot be read, is left as it is, and so is an MP3 whose tag is older than ID3v2.4, since
 * rewriting it as one would lose what it holds beyond the common fields.
 *
 * @param path - The filed track.
 * @param asked - What it was asked for as.
 * @returns Whether its tags were changed.
 */
const tagAsAsked = async (path: string, asked: AskedTags): Promise<boolean> => {
  const key = ORIGINAL_KEYS[extname(path).slice(1).toLowerCase()];

  if (key === undefined) {
    return false;
  }

  try {
    const meta = await parseFile(path, { skipCovers: true, duration: false });
    const { common } = meta;
    const patch: TagPatch = {};
    const was: Original = {};
    const note = (field: string, value: string | number | undefined): void => {
      if (value !== undefined && value !== '') {
        was[field] = value;
      }
    };

    if (asked.album !== common.album) {
      patch.album = asked.album;
      note('album', common.album);
    }

    if (asked.albumArtist !== null && asked.albumArtist !== common.albumArtist) {
      patch.albumArtist = asked.albumArtist;
      note('albumArtist', common.albumArtist);
    }

    if (asked.date !== null && asked.date !== common.date) {
      patch.date = asked.date;
      note('date', common.date ?? common.year);
    }

    if (asked.trackNumber !== null && asked.trackNumber !== common.trackNumber) {
      patch.track = { no: asked.trackNumber, of: null };
      note('trackNumber', common.trackNumber);
      note('trackTotal', common.trackTotal);
    }

    if (asked.recordingId !== null && asked.recordingId !== common.mbRecordingId) {
      patch.mbRecordingId = asked.recordingId;
      note('mbRecordingId', common.mbRecordingId);
    }

    if (asked.releaseGroupId !== null && asked.releaseGroupId !== common.mbReleaseGroupId) {
      patch.mbReleaseGroupId = asked.releaseGroupId;
      note('mbReleaseGroupId', common.mbReleaseGroupId);

      if (common.mbReleaseId !== undefined) {
        patch.mbReleaseId = null;
        note('mbReleaseId', common.mbReleaseId);
      }

      if (common.mbReleaseTrackId !== undefined) {
        patch.mbReleaseTrackId = null;
        note('mbReleaseTrackId', common.mbReleaseTrackId);
      }
    }

    if (Object.keys(patch).length === 0) {
      return false;
    }

    const original = { ...was, ...keptOriginalOf(meta) };

    await updateFile(
      path,
      Object.keys(original).length === 0
        ? patch
        : { ...patch, native: { [key]: JSON.stringify(original) } },
      { atomic: true },
    );

    return true;
  } catch {
    return false;
  }
};

export { tagAsAsked };
