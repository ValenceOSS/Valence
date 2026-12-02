import { describe, expect, it } from 'vitest';
import { FilesAnswerSchema } from './FilesAnswerSchema';

const aFile = (name: string) => ({
  name,
  sizeBytes: 10,
  url: `https://eu1.files.example.com/f/${encodeURIComponent(name)}`,
});

describe('FilesAnswerSchema', () => {
  it('reads the files of a finished download', () => {
    expect(FilesAnswerSchema.parse({ files: [aFile('a.mkv'), aFile('b.srt')] })).toEqual({
      files: [aFile('a.mkv'), aFile('b.srt')],
    });
  });

  it('refuses a file named twice', () => {
    expect(FilesAnswerSchema.safeParse({ files: [aFile('a.mkv'), aFile('a.mkv')] }).success).toBe(
      false,
    );
  });

  it('reads why a download client would not hand over the files', () => {
    expect(FilesAnswerSchema.parse({ refused: { reason: 'notReady' } })).toEqual({
      refused: { reason: 'notReady', message: null },
    });
  });

  it('reads the folder a client shares, only ever inside it', () => {
    expect(FilesAnswerSchema.parse({ folder: 'Björk/Homogenic (1997)' })).toEqual({
      folder: 'Björk/Homogenic (1997)',
    });

    for (const folder of ['/etc', '../outside', 'a/../../b', 'a\\b', '', 'a//b']) {
      expect(FilesAnswerSchema.safeParse({ folder }).success).toBe(false);
    }
  });
});
