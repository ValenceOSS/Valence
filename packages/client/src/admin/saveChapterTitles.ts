import { changeOnServer } from "@ValenceClient/query/changeOnServer";
import { ChapterTitlesSchema } from "@ValenceContracts/schemas/ChapterTitles";
import type { ChapterTitles, SaveChapterTitles } from "@ValenceContracts/schemas/ChapterTitles";
import type { ChaptersOf } from "@ValenceClient/admin/ChaptersOf.types";
import { t } from "@ValenceI18n/t";

/**
 * Saves the chapters edited for an audiobook, film or episode, or which set of them it uses.
 *
 * @param of - The audiobook, film or episode.
 * @param change - The change.
 * @returns Its chapters now.
 * @throws With the server's words where it would not save them.
 */
const saveChapterTitles = async (
  of: ChaptersOf,
  change: SaveChapterTitles,
): Promise<ChapterTitles> =>
  ChapterTitlesSchema.parse(
    await changeOnServer(
      `/api/${of.kind}/${of.id}/chapter-titles`,
      { method: "PUT", json: { use: change.use, chapters: change.chapters } },
      t("client.admin.saveChapterTitles.theChapterTitlesCouldNotBeSaved"),
    ),
  );

export { saveChapterTitles };
