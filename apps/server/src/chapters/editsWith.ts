import type { SaveChapterTitles } from "@ValenceContracts/schemas/ChapterTitles";
import type { VideoChapter } from "@ValenceContracts/schemas/VideoChapter";
import type { ChapterEdits } from "@ValenceServer/chapters/KeptEditsSchema";

const SAME_START_SECONDS = 0.05;

type ChaptersBeingEdited = {
  beneath: readonly VideoChapter[];
  lastsSeconds: number;
};

/**
 * What to keep of a change an administrator made to a title's chapters: which set they chose, and the
 * chapters they put in its place. The first starts where the title does and each runs until the next.
 * One sent without a title takes that of the chapter starting there beneath. Chapters that change
 * nothing are not kept, so the title goes on following the set beneath.
 *
 * @param chapters - The chapters being edited.
 * @param chapters.beneath - Those with no edits over them, under the set now chosen.
 * @param chapters.lastsSeconds - How long the audiobook, film or episode lasts, or none where that is
 *   not known.
 * @param change - The change.
 * @returns What to keep, or nothing where the chapters are out of order or start after the end.
 */
const editsWith = (
  { beneath, lastsSeconds }: ChaptersBeingEdited,
  { use, chapters }: SaveChapterTitles,
): ChapterEdits | null => {
  if (chapters === null) {
    return { use, edited: null };
  }

  const starts = chapters.map((chapter, at) => (at === 0 ? 0 : chapter.startSeconds));

  if (
    starts.some(
      (start, at) =>
        at > 0 && (start <= (starts[at - 1] ?? 0) || (lastsSeconds > 0 && start >= lastsSeconds)),
    )
  ) {
    return null;
  }

  const edited = chapters.map((chapter, at) => {
    const startSeconds = starts[at] ?? 0;
    const typed = chapter.title.trim();
    const under =
      at === 0
        ? beneath[0]
        : beneath.find((one) => Math.abs(one.startSeconds - startSeconds) <= SAME_START_SECONDS);

    return {
      title: typed === "" ? (under?.title ?? null) : typed,
      startSeconds,
      endSeconds: starts[at + 1] ?? Math.max(lastsSeconds, startSeconds),
    };
  });
  const changesNothing =
    edited.length === beneath.length &&
    edited.every((chapter, at) => {
      const under = beneath[at];

      return (
        under !== undefined &&
        (chapter.title ?? "") === (under.title ?? "") &&
        (at === 0 || Math.abs(chapter.startSeconds - under.startSeconds) <= SAME_START_SECONDS)
      );
    });

  return changesNothing
    ? { use, edited: null }
    : { use, edited: { lastsSeconds, chapters: edited } };
};

export { editsWith };
