import type { VideoChapter } from "@ValenceContracts/schemas/VideoChapter";
import { CREDITS_BOUNDS } from "@ValenceServer/segments/SegmentProvider";
import { kindOfChapter } from "@ValenceServer/segments/kindOfChapter";

type ChapterCredits = { startSeconds: number; endSeconds: number; isSettled: boolean };

/**
 * Finds a film's credits from the last chapter named for them, running to the next chapter, settled
 * where less than a credits' worth of story follows before a preview or the end.
 *
 * @param chapters - The film's chapters, in order.
 * @param durationSeconds - How long it runs.
 * @returns Where the credits run and whether the chapter settles it, or null where no chapter is
 *   named for them or the one that is runs implausibly short or long.
 */
const creditsFromChapters = (
  chapters: readonly VideoChapter[],
  durationSeconds: number,
): ChapterCredits | null => {
  const marks = [...chapters.map((chapter) => chapter.startSeconds), durationSeconds];

  for (let index = chapters.length - 1; index >= 0; index -= 1) {
    const chapter = chapters[index];
    const nextStart = marks[index + 1];

    if (chapter === undefined || nextStart === undefined) {
      continue;
    }

    if (kindOfChapter(chapter.title, chapter.startSeconds, durationSeconds) !== "credits") {
      continue;
    }

    const length = nextStart - chapter.startSeconds;

    if (length < CREDITS_BOUNDS.minSeconds || length > CREDITS_BOUNDS.maxSeconds) {
      return null;
    }

    const previewAt =
      chapters
        .slice(index + 1)
        .find(
          (later) => kindOfChapter(later.title, later.startSeconds, durationSeconds) === "preview",
        )?.startSeconds ?? durationSeconds;

    return {
      startSeconds: chapter.startSeconds,
      endSeconds: nextStart,
      isSettled: previewAt - nextStart < CREDITS_BOUNDS.minSeconds,
    };
  }

  return null;
};

export type { ChapterCredits };

export { creditsFromChapters };
