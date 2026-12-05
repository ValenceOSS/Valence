import { describe, expect, it } from 'vitest';
import { shelfItemOfUnreadable } from './shelfItemOfUnreadable';

const FILE = {
  path: '/books/Author/Locked Book/01.m4b',
  libraryId: 'books',
  libraryName: 'Audiobooks',
  reason: { code: null, message: 'This file is empty.', values: {} },
  atMs: Date.UTC(2026, 11, 3),
  isFolder: false,
  sizeBytes: 52_428_800,
};

describe('shelfItemOfUnreadable', () => {
  it('says the file is not in the library and why, with a way to its folder', () => {
    expect(shelfItemOfUnreadable(FILE, '/books', false)).toMatchObject({
      id: 'unreadable:/books/Author/Locked Book/01.m4b',
      name: 'Locked Book',
      detail: 'Not in the library. This file is empty.',
      cover: null,
      sizeBytes: 52_428_800,
      onCorrect: null,
      place: { shown: 'Author/Locked Book/01.m4b', folder: '/books/Author/Locked Book' },
      unreadable: FILE,
    });
  });

  it('keeps the shape of the shelf’s covers', () => {
    expect(shelfItemOfUnreadable(FILE, '/books', true).isSquare).toBe(true);
  });
});
