import type { MatchedChapter } from '@ValenceServer/books/matching/MatchedChapter';

type HeardFile = {
  title: string;
  durationSeconds?: number | null | undefined;
  marks?: readonly MatchedChapter[] | undefined;
};

/**
 * An audiobook's chapters timed across the whole book rather than inside each of its files: the ones
 * a file marks inside itself, and the file itself where it marks none.
 *
 * @param files - The book's audio files, in order.
 * @returns Its chapters, in order.
 */
const chaptersAcross = (files: readonly HeardFile[]): MatchedChapter[] => {
  let start = 0;

  return files.flatMap((file) => {
    const from = start;
    const lasts = file.durationSeconds ?? 0;
    const marks = file.marks ?? [];

    start += lasts;

    return marks.length === 0
      ? [{ title: file.title, startSeconds: from, endSeconds: from + lasts }]
      : marks.map((mark) => ({
          title: mark.title,
          startSeconds: from + mark.startSeconds,
          endSeconds: from + mark.endSeconds,
        }));
  });
};

export type { HeardFile };

export { chaptersAcross };
