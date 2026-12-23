import { describe, expect, it, vi } from 'vitest';
import type { AudiobookCatalogue } from './AudiobookCatalogue';
import type { AudiobookFound } from './AudiobookFound';
import type { BookMatchSubject } from './BookMatchSubject';
import { chaptersForRecording } from './chaptersForRecording';

const CHAPTERS = [{ title: 'Dawn', startSeconds: 0, endSeconds: 200 }];

const FOUND: AudiobookFound = {
  source: 'audible',
  id: 'B000000001',
  asin: 'B000000001',
  title: 'Harbour Lights',
  subtitle: null,
  authors: [],
  narrators: [],
  series: null,
  year: null,
  runtimeSeconds: 200,
  overview: null,
  genres: [],
  publisher: null,
  language: null,
  isAbridged: false,
  coverUrl: null,
};

const subject = (seconds: number | null): BookMatchSubject => ({
  book: {
    id: '6f4e0c1a-8b0b-4c55-9d7d-6a6a7f0c0002',
    libraryId: '2b6f0cc9-04f0-4f26-9f1a-1d5b2ea92d9f',
    title: 'Harbour Lights',
    layout: 'audio',
    direction: 'leftToRight',
    year: null,
    overview: null,
    genres: null,
    authors: null,
    rating: null,
    hasCover: false,
    chapterCount: 1,
    addedAt: '2026-09-18T00:00:00.000Z',
    updatedAt: '2026-09-18T00:00:00.000Z',
  },
  seconds,
  files: [],
  asin: null,
});

const catalogue: AudiobookCatalogue = {
  sources: () => Promise.resolve([]),
  search: () => Promise.resolve([]),
  find: () => Promise.resolve(null),
  chapters: vi.fn(() => Promise.resolve({ runtimeSeconds: null, chapters: CHAPTERS })),
  picture: () => Promise.resolve(null),
};

describe('chaptersForRecording', () => {
  it('gives the chapters only of a recording that lasts as long as the files', async () => {
    await expect(chaptersForRecording(catalogue, subject(202), FOUND)).resolves.toEqual(CHAPTERS);
    await expect(chaptersForRecording(catalogue, subject(300), FOUND)).resolves.toBeNull();
  });

  it('asks for none where the length or the ASIN is not known', async () => {
    vi.mocked(catalogue.chapters).mockClear();

    await expect(chaptersForRecording(catalogue, subject(null), FOUND)).resolves.toBeNull();
    await expect(
      chaptersForRecording(catalogue, subject(200), { ...FOUND, asin: null }),
    ).resolves.toBeNull();
    expect(catalogue.chapters).not.toHaveBeenCalled();
  });
});
