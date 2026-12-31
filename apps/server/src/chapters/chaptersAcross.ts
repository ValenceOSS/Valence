import type { MatchedChapter } from "@ValenceServer/books/matching/MatchedChapter";

type HeardFile = {
  title: string;
  durationSeconds?: number | null | undefined;
  marks?: readonly MatchedChapter[] | undefined;
};

/**
 * An audiobook's chapters timed across the whole book rather than inside each of its files: the ones
 * a file marks inside itself, and the file itself where it marks none. A chapter that runs on from
 * one file into the next is one chapter.
 *
 * @param files - The book's audio files, in order.
 * @returns Its chapters, in order.
 */
const chaptersAcross = (files: readonly HeardFile[]): MatchedChapter[] => {
  const across: MatchedChapter[] = [];
  let from = 0;

  for (const file of files) {
    const lasts = file.durationSeconds ?? 0;
    const marks = file.marks ?? [];

    for (const mark of marks.length === 0
      ? [{ title: file.title, startSeconds: 0, endSeconds: lasts }]
      : marks) {
      const last = across.at(-1);
      const endSeconds = from + mark.endSeconds;

      if (mark.continues === true && last !== undefined) {
        across[across.length - 1] = { ...last, endSeconds };
      } else {
        across.push({ title: mark.title, startSeconds: from + mark.startSeconds, endSeconds });
      }
    }

    from += lasts;
  }

  return across;
};

export type { HeardFile };

export { chaptersAcross };
