import { SHOWCASE_BOOKS } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/SHOWCASE_BOOKS';

const SHOWCASE_READINGS = SHOWCASE_BOOKS.slice(0, 3).map((book, at) => ({
  book,
  chapterId: `00000000-0000-4000-8000-0000000004${at.toString().padStart(2, '0')}`,
  chapterTitle: `Chapter ${(at * 5 + 7).toString()}`,
  pageNumber: 120 + at * 40,
  pageCount: 480,
  fraction: [0.42, 0.68, 0.17][at] ?? 0.3,
  isFinished: false,
  updatedAt: `2026-12-1${(4 - at).toString()}T20:00:00.000Z`,
}));

export { SHOWCASE_READINGS };
