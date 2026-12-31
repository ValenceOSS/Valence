import type { RecordingChapters } from "@ValenceServer/books/matching/RecordingChapters";

/**
 * A recording's chapters as they fall in a copy without the words Audible puts before and after every
 * book: each starts that much sooner, and one that held nothing else is left out.
 *
 * @param recording - The recording as Audible sells it.
 * @returns It without Audible's own words.
 */
const withoutBranding = (recording: RecordingChapters): RecordingChapters => {
  const { chapters, runtimeSeconds, introSeconds, outroSeconds } = recording;
  const lasts = (runtimeSeconds ?? chapters.at(-1)?.endSeconds ?? 0) - introSeconds - outroSeconds;
  const within = (seconds: number) => Math.min(Math.max(seconds - introSeconds, 0), lasts);

  return {
    chapters: chapters
      .map((chapter) => ({
        ...chapter,
        startSeconds: within(chapter.startSeconds),
        endSeconds: within(chapter.endSeconds),
      }))
      .filter((chapter) => chapter.endSeconds > chapter.startSeconds),
    runtimeSeconds: lasts,
    introSeconds: 0,
    outroSeconds: 0,
  };
};

export { withoutBranding };
