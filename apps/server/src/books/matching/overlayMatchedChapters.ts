import { lastsAsLong } from "@ValenceServer/chapters/lastsAsLong";
import type { MatchedChapter } from "@ValenceServer/books/matching/MatchedChapter";

const TOLERANCE_SECONDS = 2;

type ChapterFile = {
  title: string;
  durationSeconds?: number | null | undefined;
  marks?: readonly { title: string; startSeconds: number; endSeconds: number }[] | undefined;
};

/**
 * Lays the chapters a match gave an audiobook over its files, in their order: where each file holds
 * one chapter, starting where the file does, the file takes the chapter's title; otherwise each file
 * holds the chapters that start inside it, as marks timed from the file's own start, in place of the
 * marks it carried. A file a chapter runs on into from the one before starts with the rest of it,
 * marked as going on, so it is not taken for a chapter of its own. Files are left as they are where no chapters were matched, or where they no
 * longer last as long as the chapters do, as when the files were swapped for another edition.
 *
 * @param files - The book's audio files, in order.
 * @param chapters - The chapters, timed across the whole book.
 * @param leewaySeconds - How far before a file a chapter can start and still be taken for its start.
 * @returns The files with their chapters.
 */
const overlayMatchedChapters = <File extends ChapterFile>(
  files: readonly File[],
  chapters: readonly MatchedChapter[],
  leewaySeconds = TOLERANCE_SECONDS,
): File[] => {
  if (chapters.length === 0 || files.length === 0) {
    return [...files];
  }

  const starts = files.reduce<number[]>(
    (all, file, at) => [...all, (all[at] ?? 0) + (file.durationSeconds ?? 0)],
    [0],
  );
  const lasts = starts.at(-1) ?? 0;
  const chaptersLast = Math.max(...chapters.map((one) => one.endSeconds));

  if (lasts > 0 && !lastsAsLong(lasts, chaptersLast)) {
    return [...files];
  }
  const leewayAt = (at: number): number =>
    Math.min(leewaySeconds, ((starts[at] ?? 0) - (starts[at - 1] ?? 0)) / 2);
  const inside = files.map((_file, at) => {
    const start = starts[at] ?? 0;
    const end = starts[at + 1] ?? start;
    const isLast = at === files.length - 1;

    return chapters
      .filter(
        (chapter) =>
          chapter.startSeconds >= start - leewayAt(at) &&
          (isLast || chapter.startSeconds < end - leewayAt(at + 1)),
      )
      .map((chapter) => ({
        title: chapter.title,
        startSeconds: Math.max(0, chapter.startSeconds - start),
        endSeconds: Math.max(0, Math.min(chapter.endSeconds, end) - start),
      }));
  });
  const isOneEach = inside.every(
    (held) => held.length === 1 && (held[0]?.startSeconds ?? Infinity) <= leewaySeconds,
  );

  return files.map((file, at) => {
    const held = inside[at] ?? [];

    if (isOneEach) {
      return { ...file, title: held[0]?.title ?? file.title, marks: [] };
    }

    const start = starts[at] ?? 0;
    const running = chapters.findLast(
      (chapter) => at > 0 && chapter.startSeconds < start - leewayAt(at),
    );
    const until = held[0]?.startSeconds ?? (starts[at + 1] ?? start) - start;

    return {
      ...file,
      marks:
        running === undefined || until <= leewaySeconds
          ? held
          : [
              { title: running.title, startSeconds: 0, endSeconds: until, continues: true },
              ...held,
            ],
    };
  });
};

export { overlayMatchedChapters };
