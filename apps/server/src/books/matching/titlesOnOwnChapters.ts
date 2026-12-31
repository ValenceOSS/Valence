import type { MatchedChapter } from "@ValenceServer/books/matching/MatchedChapter";

const FURTHEST_APART_SECONDS = 45;

const ALWAYS_CLOSE_SECONDS = 5;

const LONGEST_CREDITS_SECONDS = 120;

/**
 * Gives an audiobook's own chapters the titles of a recording's, keeping their own times, where the
 * two are the same chapters: as many of them, each starting at nearly the same place once the
 * recording is stretched to the files' length. A short chapter for the credits at either end of the
 * recording may be missing from the files.
 *
 * @param own - The files' chapters, timed across the whole book.
 * @param lastsSeconds - How long the files last.
 * @param chapters - The recording's chapters.
 * @param runtimeSeconds - How long the recording lasts.
 * @returns The files' chapters with the recording's titles, or nothing where they are not the same.
 */
const titlesOnOwnChapters = (
  own: readonly MatchedChapter[],
  lastsSeconds: number,
  chapters: readonly MatchedChapter[],
  runtimeSeconds: number,
): MatchedChapter[] | null => {
  if (own.length < 2 || runtimeSeconds <= 0) {
    return null;
  }

  const isCredits = (chapter: MatchedChapter | undefined): boolean =>
    chapter !== undefined && chapter.endSeconds - chapter.startSeconds <= LONGEST_CREDITS_SECONDS;
  const [fromSecond, toLastButOne] = [isCredits(chapters[0]), isCredits(chapters.at(-1))];
  const readings = [
    chapters,
    ...(fromSecond ? [chapters.slice(1)] : []),
    ...(toLastButOne ? [chapters.slice(0, -1)] : []),
    ...(fromSecond && toLastButOne ? [chapters.slice(1, -1)] : []),
  ].filter((reading) => reading.length === own.length);
  const stretch = lastsSeconds / runtimeSeconds;
  let best: { apart: number; titles: string[] } | null = null;

  for (const reading of readings) {
    let apart = 0;

    for (const [at, chapter] of own.entries()) {
      const before = own[at - 1];
      const other = reading[at];

      if (before === undefined || other === undefined) {
        continue;
      }

      const away = Math.abs(chapter.startSeconds - other.startSeconds * stretch);
      const shorter = Math.min(
        chapter.startSeconds - before.startSeconds,
        chapter.endSeconds - chapter.startSeconds,
      );
      const allowed = Math.max(ALWAYS_CLOSE_SECONDS, Math.min(FURTHEST_APART_SECONDS, shorter / 2));

      apart += away <= allowed ? away : Infinity;
    }

    if (Number.isFinite(apart) && (best === null || apart < best.apart)) {
      best = { apart, titles: reading.map((chapter) => chapter.title) };
    }
  }

  const titles = best?.titles;

  return titles === undefined
    ? null
    : own.map((chapter, at) => ({ ...chapter, title: titles[at] ?? chapter.title }));
};

export { titlesOnOwnChapters };
