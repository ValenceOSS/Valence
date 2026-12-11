import { stat } from 'node:fs/promises';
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
 * asked as, its artist and the year it first came out, its MusicBrainz release group, and for a
 * song its title, recording, and disc and place on the album. A date is only changed where its year
 * differs, so a file already dated that year is not rewritten for the day. Nothing else is touched,
 * so the file keeps its genres, lyrics, loudness, cover and the rest. A release from another
 * release group is taken off, since a media server splits an album by it. What each changed field
 * said before is kept in the file, in a `VALENCE_ORIGINAL` tag, the first time only, so tagging it
 * again never loses where it came from.
 *
 * A file still hard linked to a download that keeps its files, to seed them, is left as it is,
 * since tagging it would mean a second copy of it beside the one seeding. Otherwise it is written
 * through a copy renamed into place, which leaves the download's own copy, soon cleared away, as it
 * was. A file in a format whose tags cannot be written, or that cannot be read, is
 * left as it is, and so is an MP3 whose tag is older than ID3v2.4, since
 * rewriting it as one would lose what it holds beyond the common fields.
 *
 * @param path - The filed track.
 * @param asked - What it was asked for as.
 * @param isKeepingSource - Whether the download it came from keeps its files.
 * @returns Whether its tags were changed.
 */
const tagAsAsked = async (
  path: string,
  asked: AskedTags,
  isKeepingSource: boolean,
): Promise<boolean> => {
  const key = ORIGINAL_KEYS[extname(path).slice(1).toLowerCase()];

  if (key === undefined) {
    return false;
  }

  try {
    if (isKeepingSource && (await stat(path)).nlink > 1) {
      return false;
    }

    const meta = await parseFile(path, { skipCovers: true, duration: false });
    const { common } = meta;
    const patch: TagPatch = {};
    const was: Original = {};
    const note = (field: string, value: string | number | undefined): void => {
      if (value !== undefined && value !== '') {
        was[field] = value;
      }
    };

    if (asked.title !== null && asked.title !== common.title) {
      patch.title = asked.title;
      note('title', common.title);
    }

    if (asked.album !== common.album) {
      patch.album = asked.album;
      note('album', common.album);
    }

    if (asked.albumArtist !== null && asked.albumArtist !== common.albumArtist) {
      patch.albumArtist = asked.albumArtist;
      note('albumArtist', common.albumArtist);
    }

    if (
      asked.date !== null &&
      asked.date.slice(0, 4) !== (common.date ?? common.year?.toString() ?? '').slice(0, 4)
    ) {
      patch.date = asked.date;
      note('date', common.date ?? common.year);
    }

    if (asked.trackNumber !== null && asked.trackNumber !== common.trackNumber) {
      patch.track = { no: asked.trackNumber, of: null };
      note('trackNumber', common.trackNumber);
      note('trackTotal', common.trackTotal);
    }

    if (asked.discNumber !== null && asked.discNumber !== common.discNumber) {
      patch.disk = { no: asked.discNumber, of: null };
      note('discNumber', common.discNumber);
      note('discTotal', common.discTotal);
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
