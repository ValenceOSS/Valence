import { parseFile } from 'music-metadata';
import type { IAudioMetadata, IOptions } from 'music-metadata';

/**
 * Reads an audio file's format and tags, and where that fails, reads it again without the parts most
 * often written badly: its embedded pictures, then its chapter list, then both.
 *
 * A picture is the part of a file most often written badly: a tagger that stores a cover as base64
 * text in a FLAC or Ogg comment can leave it truncated or padded wrongly, and the reader then throws
 * on the picture and gives nothing at all, so a track or book that plays perfectly was counted as
 * unreadable. An audiobook's chapter list is the other: the reader expects each chapter's title in
 * a chunk of its own, and an m4b that keeps several titles in one chunk, as FFmpeg writes it when
 * the titles differ in length, makes it throw. Without the part that failed, the rest of the file is
 * read as usual; only the broken cover, or the chapters, are lost, and a scan reads the chapters
 * again with FFmpeg.
 *
 * @param path - The file.
 * @param options - What to read, as the reader takes it.
 * @returns What was read.
 * @throws The first reading's error, where the file cannot be read even without those parts.
 */
const parseAudioFile = async (path: string, options: IOptions): Promise<IAudioMetadata> => {
  try {
    return await parseFile(path, options);
  } catch (error) {
    const withoutPictures = options.skipCovers === true ? [] : [{ skipCovers: true }];
    const withoutChapters = options.includeChapters === true ? [{ includeChapters: false }] : [];
    const withoutBoth =
      withoutPictures.length > 0 && withoutChapters.length > 0
        ? [{ skipCovers: true, includeChapters: false }]
        : [];

    for (const leftOut of [...withoutPictures, ...withoutChapters, ...withoutBoth]) {
      const read = await parseFile(path, { ...options, ...leftOut }).catch(() => null);

      if (read !== null) {
        return read;
      }
    }

    throw error;
  }
};

export { parseAudioFile };
