import { describe, expect, it } from 'vitest';
import { emptyDay } from './emptyDay';

describe('emptyDay', () => {
  it('reads a day with nothing played as nought of every kind', () => {
    expect(emptyDay('2026-12-15')).toEqual({
      day: '2026-12-15',
      videoSeconds: 0,
      musicSeconds: 0,
      booksSeconds: 0,
      readingSeconds: 0,
      extraSeconds: 0,
    });
  });
});
