import type { MatchedChapter } from "@ValenceServer/books/matching/MatchedChapter";

const SNAPS_WITHIN_SECONDS = 5;

/**
 * Which of some moments is nearest to one.
 *
 * @param moments - The moments.
 * @param seconds - The one to be near.
 * @returns The nearest, or nothing where there are none.
 */
const nearest = (moments: readonly number[], seconds: number): number | null =>
  moments.reduce<number | null>(
    (best, one) =>
      best === null || Math.abs(one - seconds) < Math.abs(best - seconds) ? one : best,
    null,
  );

/**
 * Lays a recording's chapters over files that last as long as it does. One starting within a few
 * seconds of a chapter the files mark themselves starts there instead, since the files know best
 * where their own chapters are, and each runs until the next.
 *
 * @param own - The files' chapters, timed across the whole book.
 * @param lastsSeconds - How long the files last.
 * @param chapters - The recording's chapters.
 * @returns The recording's chapters, timed for the files.
 */
const snapToOwnChapters = (
  own: readonly MatchedChapter[],
  lastsSeconds: number,
  chapters: readonly MatchedChapter[],
): MatchedChapter[] => {
  const kept = chapters.filter((chapter) => chapter.startSeconds < lastsSeconds);
  const theirs = kept.map((chapter) => chapter.startSeconds);
  const ours = own.map((chapter) => chapter.startSeconds);
  const starts = theirs.map((start) => {
    const near = nearest(ours, start);

    return near !== null &&
      Math.abs(near - start) <= SNAPS_WITHIN_SECONDS &&
      nearest(theirs, near) === start
      ? near
      : start;
  });

  return kept.map((chapter, at) => ({
    title: chapter.title,
    startSeconds: starts[at] ?? chapter.startSeconds,
    endSeconds: starts[at + 1] ?? lastsSeconds,
  }));
};

export { snapToOwnChapters };
