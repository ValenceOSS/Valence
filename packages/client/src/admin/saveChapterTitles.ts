import { changeOnServer } from '@ValenceClient/query/changeOnServer';
import { ChapterTitlesSchema } from '@ValenceContracts/schemas/ChapterTitles';
import type { ChapterTitles, SaveChapterTitles } from '@ValenceContracts/schemas/ChapterTitles';
import type { ChaptersOf } from './ChaptersOf.types';
import { say } from '@ValenceI18n/say';

/**
 * Saves the chapter titles typed for an audiobook, film or episode, or which set of them it uses.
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
      { method: 'PUT', json: { use: change.use, titles: change.titles } },
      say('client.admin.saveChapterTitles.theChapterTitlesCouldNotBeSaved'),
    ),
  );

export { saveChapterTitles };
