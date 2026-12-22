import { readFromServer } from '@ValenceClient/query/readFromServer';
import { ChapterSetupSchema } from '@ValenceContracts/schemas/ChapterSettings';
import type { ChapterSetup } from '@ValenceContracts/schemas/ChapterSettings';

/**
 * Reads how the server finds chapter titles, and whether it has Whisper to listen for them.
 *
 * @returns The setup.
 */
const fetchChapterSetup = (): Promise<ChapterSetup> =>
  readFromServer('/api/admin/chapters', ChapterSetupSchema);

export { fetchChapterSetup };
