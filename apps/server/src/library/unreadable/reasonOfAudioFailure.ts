import { extname } from 'node:path';
import { saying } from '@ValenceI18n/saying';
import type { Said } from '@ValenceI18n/SaidSchema';
import { SoundlessFileError } from './SoundlessFileError';

const DAMAGED = new Set([
  'UnexpectedFileContentError',
  'FieldDecodingError',
  'InternalParserError',
  'EndOfStreamError',
]);

/**
 * Says why a file could not be read as audio, from what reading it threw: no sound in it, a kind of
 * file that could not be told, a format that is not read, or contents that do not hold together.
 * What the reader said is kept in brackets, for whoever has to look into it.
 *
 * @param path - The file.
 * @param error - What reading it threw.
 * @returns The reason to keep against the file.
 */
const reasonOfAudioFailure = (path: string, error: Error): Said => {
  if (error instanceof SoundlessFileError) {
    return error.reason;
  }

  const detail = error.message;

  if (error.name === 'CouldNotDetermineFileTypeError') {
    return saying('server.library.unreadable.unknownKind', {
      extension: extname(path).slice(1).toLowerCase(),
      detail,
    });
  }

  if (error.name === 'UnsupportedFileTypeError') {
    return saying('server.library.unreadable.unsupported', { detail });
  }

  return DAMAGED.has(error.name)
    ? saying('server.library.unreadable.damaged', { detail })
    : saying('server.library.unreadable.failed', { detail });
};

export { reasonOfAudioFailure };
