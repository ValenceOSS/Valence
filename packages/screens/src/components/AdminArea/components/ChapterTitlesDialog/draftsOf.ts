import { clockToTheTenth } from "@ValenceScreens/admin/clockToTheTenth";
import type { VideoChapter } from "@ValenceContracts/schemas/VideoChapter";
import type { ChapterDraft } from "@ValenceScreens/components/AdminArea/components/ChapterTitlesDialog/ChapterDraft.types";

/**
 * A title's chapters as they are laid out to be edited. The first starts where the title does.
 *
 * @param chapters - The chapters.
 * @returns A row for each.
 */
const draftsOf = (chapters: readonly VideoChapter[]): ChapterDraft[] =>
  chapters.map((chapter, at) => {
    const startSeconds = at === 0 ? 0 : chapter.startSeconds;

    return {
      key: at.toString(),
      title: chapter.title ?? "",
      clock: clockToTheTenth(startSeconds),
      startSeconds,
    };
  });

export { draftsOf };
