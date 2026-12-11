import { describe, expect, it } from 'vitest';
import { AudibleBookSchema } from './AudibleBookSchema';

const BOOK = {
  asin: 'B000000001',
  title: 'A Book',
  authors: ['An Author'],
  narrators: ['A Narrator'],
  series: { asin: 'B000000002', name: 'A Series', position: '1' },
  releaseDate: '2026-01-01',
  runtimeMinutes: 600,
  coverUrl: null,
  genres: ['Fantasy'],
};

describe('AudibleBookSchema', () => {
  it('reads back a book kept on disk as it was kept', () => {
    expect(AudibleBookSchema.parse(JSON.parse(JSON.stringify(BOOK)))).toEqual(BOOK);
  });

  it('refuses something kept that is not a book', () => {
    expect(AudibleBookSchema.safeParse({ asin: 'B000000001' }).success).toBe(false);
  });
});
