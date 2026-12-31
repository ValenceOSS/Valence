import { readFromServer } from "@ValenceClient/query/readFromServer";
import { ChapterTitlesSchema } from "@ValenceContracts/schemas/ChapterTitles";
import type { ChapterTitles } from "@ValenceContracts/schemas/ChapterTitles";
import type { ChaptersOf } from "@ValenceClient/admin/ChaptersOf.types";

/**
 * Reads the chapter titles of an audiobook, film or episode for an administrator to edit.
 *
 * @param of - The audiobook, film or episode.
 * @returns Its chapters, and where they come from.
 */
const fetchChapterTitles = (of: ChaptersOf): Promise<ChapterTitles> =>
  readFromServer(`/api/${of.kind}/${of.id}/chapter-titles`, ChapterTitlesSchema);

export { fetchChapterTitles };
