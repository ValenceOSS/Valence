import { clockToTheTenth } from "@ValenceScreens/admin/clockToTheTenth";
import type { ChapterDraft } from "@ValenceScreens/components/AdminArea/components/ChapterTitlesDialog/ChapterDraft.types";

/**
 * Moves every chapter but the first, which starts where the title does, later or earlier.
 *
 * @param drafts - The chapters being edited, in order.
 * @param seconds - How much later, or earlier where it is less than nought.
 * @returns Them, moved.
 */
const movedBy = (drafts: readonly ChapterDraft[], seconds: number): ChapterDraft[] =>
  drafts.map((draft, at) => {
    if (at === 0 || draft.startSeconds === null) {
      return draft;
    }

    const startSeconds = Math.max(draft.startSeconds + seconds, 0);

    return { ...draft, startSeconds, clock: clockToTheTenth(startSeconds) };
  });

export { movedBy };
