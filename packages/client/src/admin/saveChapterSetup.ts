import { ChapterSetupSchema } from '@ValenceContracts/schemas/ChapterSettings';
import type { ChapterSettings, ChapterSetup } from '@ValenceContracts/schemas/ChapterSettings';

/**
 * Changes how the server finds chapter titles.
 *
 * @param change - The settings, whole.
 * @returns The setup as saved, or nothing where the server would not take it.
 */
const saveChapterSetup = async (change: ChapterSettings): Promise<ChapterSetup | null> => {
  const response = await fetch('/api/admin/chapters', {
    method: 'PUT',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(change),
  }).catch(() => null);

  if (response === null || !response.ok) {
    return null;
  }

  return ChapterSetupSchema.parse(await response.json());
};

export { saveChapterSetup };
