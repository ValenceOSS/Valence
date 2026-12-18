import { describe, expect, it } from 'vitest';
import type { DroppedEntry } from './FileInput.types';
import { filesOf } from './filesOf';

const file = (name: string) => new File(['x'], name);

const fileEntry = (f: File): DroppedEntry => ({
  isFile: true,
  isDirectory: false,
  file: (done) => done(f),
});

describe('filesOf', () => {
  it('takes the plain files when nothing was dropped as an entry', async () => {
    const one = file('a.srt');
    expect(await filesOf({ items: [], files: [one] })).toEqual([one]);
  });

  it('opens dropped folders all the way down', async () => {
    const a = file('a.mkv');
    const b = file('b.mkv');
    let read = false;
    const folder: DroppedEntry = {
      isFile: false,
      isDirectory: true,
      createReader: () => ({
        readEntries: (done) => {
          const batch = read ? [] : [fileEntry(b)];
          read = true;
          done(batch);
        },
      }),
    };
    const items = [{ webkitGetAsEntry: () => fileEntry(a) }, { webkitGetAsEntry: () => folder }];
    expect(await filesOf({ items, files: [] })).toEqual([a, b]);
  });

  it('skips a file that cannot be read', async () => {
    const broken: DroppedEntry = {
      isFile: true,
      isDirectory: false,
      file: (_done, failed) => failed(),
    };
    expect(await filesOf({ items: [{ webkitGetAsEntry: () => broken }], files: [] })).toEqual([]);
  });
});
