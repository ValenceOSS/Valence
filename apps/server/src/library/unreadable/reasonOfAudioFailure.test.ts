import { describe, expect, it } from 'vitest';
import { saying } from '@ValenceI18n/saying';
import { SoundlessFileError } from './SoundlessFileError';
import { reasonOfAudioFailure } from './reasonOfAudioFailure';

/**
 * An error by the name a reader gives it.
 *
 * @param name - The name.
 * @param message - What it says.
 * @returns The error.
 */
const named = (name: string, message: string): Error => Object.assign(new Error(message), { name });

describe('reasonOfAudioFailure', () => {
  it('passes on why a file holds nothing to listen to', () => {
    const reason = saying('server.library.unreadable.noLength');

    expect(reasonOfAudioFailure('/books/a.m4b', new SoundlessFileError(reason))).toBe(reason);
  });

  it('says a kind of file could not be told, naming what it claims to be', () => {
    expect(
      reasonOfAudioFailure(
        '/books/Book.M4B',
        named('CouldNotDetermineFileTypeError', 'Failed to determine audio format'),
      ),
    ).toMatchObject({
      code: 'server.library.unreadable.unknownKind',
      message:
        'Valence couldn’t tell what kind of file this is. It may be damaged, or not really a .m4b file. (Failed to determine audio format)',
    });
  });

  it('says a format is not one that is read', () => {
    expect(
      reasonOfAudioFailure('/books/a.wma', named('UnsupportedFileTypeError', 'Unsupported: asf')),
    ).toMatchObject({
      code: 'server.library.unreadable.unsupported',
      values: { detail: 'Unsupported: asf' },
    });
  });

  it('says a file looks damaged where its contents do not hold together', () => {
    expect(
      reasonOfAudioFailure('/books/a.mp3', named('EndOfStreamError', 'End-Of-Stream')),
    ).toMatchObject({
      code: 'server.library.unreadable.damaged',
      values: { detail: 'End-Of-Stream' },
    });
  });

  it('keeps any other failure in its own words', () => {
    expect(reasonOfAudioFailure('/books/a.mp3', new Error('Something odd'))).toMatchObject({
      code: 'server.library.unreadable.failed',
      values: { detail: 'Something odd' },
    });
  });
});
