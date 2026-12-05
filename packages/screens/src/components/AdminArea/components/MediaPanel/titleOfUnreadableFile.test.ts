import { describe, expect, it } from 'vitest';
import { titleOfUnreadableFile } from './titleOfUnreadableFile';

const FILE = {
  path: '/films/Broken (2026)/Broken (2026).mkv',
  libraryId: 'films',
  libraryName: 'Films',
  reason: { code: null, message: 'That file could not be probed.', values: {} },
  atMs: Date.UTC(2026, 11, 3),
  isFolder: false,
  sizeBytes: null,
};

describe('titleOfUnreadableFile', () => {
  it('names a file after the folder it sits in, and keeps the file it stands for', () => {
    const title = titleOfUnreadableFile(FILE, '/films');

    expect(title).toMatchObject({ id: 'unreadable:/films/Broken (2026)/Broken (2026).mkv' });
    expect(title.name).toBe('Broken (2026)');
    expect(title.unreadable).toBe(FILE);
  });

  it('names a file sitting in the library itself after the file, without its extension', () => {
    expect(titleOfUnreadableFile({ ...FILE, path: '/films/Loose.mkv' }, '/films').name).toBe(
      'Loose',
    );
  });

  it('says it was found when the scan could not read it, and nothing about its size', () => {
    const title = titleOfUnreadableFile(FILE, '/films');

    expect(title.addedAt).toBe('2026-12-03T00:00:00.000Z');
    expect(title.sizeBytes).toBeNull();
  });
});
