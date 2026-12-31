import type { ChapterDraft } from "@ValenceScreens/components/AdminArea/components/ChapterTitlesDialog/ChapterDraft.types";

/**
 * Whether a chapter being edited cannot start where it says: its time does not read as one, does not
 * come after the chapter before it, or falls after the end.
 *
 * @param drafts - Every chapter being edited, in order.
 * @param at - Which of them.
 * @param lastsSeconds - How long the title lasts, none where that is not known.
 * @returns Whether its time needs changing.
 */
const isOutOfPlace = (
  drafts: readonly ChapterDraft[],
  at: number,
  lastsSeconds: number,
): boolean => {
  const start = drafts[at]?.startSeconds ?? null;

  if (at === 0) {
    return false;
  }

  const before = drafts.slice(0, at).findLast((draft) => draft.startSeconds !== null)?.startSeconds;

  return start === null || start <= (before ?? 0) || (lastsSeconds > 0 && start >= lastsSeconds);
};

export { isOutOfPlace };
