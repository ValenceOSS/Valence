import { parseFile } from 'music-metadata';
import type { IAudioMetadata, IOptions } from 'music-metadata';

/**
 * Reads an audio file's format and tags, and where that fails, reads it again without its embedded
 * pictures.
 *
 * A picture is the part of a file most often written badly: a tagger that stores a cover as base64
 * text in a FLAC or Ogg comment can leave it truncated or padded wrongly, and the reader then throws
 * on the picture and gives nothing at all, so a track or book that plays perfectly was counted as
 * unreadable. Without the pictures the rest of the file is read as usual; only the broken cover is
 * lost.
 *
 * @param path - The file.
 * @param options - What to read, as the reader takes it.
 * @returns What was read.
 * @throws The first reading's error, where the file cannot be read even without its pictures.
 */
const parseAudioFile = async (path: string, options: IOptions): Promise<IAudioMetadata> => {
  try {
    return await parseFile(path, options);
  } catch (error) {
    if (options.skipCovers === true) {
      throw error;
    }

    return parseFile(path, { ...options, skipCovers: true }).catch(() => {
      throw error;
    });
  }
};

export { parseAudioFile };
