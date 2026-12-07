import type { IndexerDefinitionSetting } from '@ValenceContracts/schemas/IndexerDefinition';

/**
 * Sorts what a site's definition asks for into rows to draw: a row for each setting that takes a
 * value, carrying the notes written about it, and the notes that are about the site as a whole. A
 * definition writes a note about a setting straight after it, titled — "About filtering by
 * uploader" — so a titled note goes with the setting before it, behind that setting's information
 * button, and an untitled one, or one with nothing before it, is about the site.
 *
 * @param settings - What the definition asks for, in its order.
 * @returns The rows, each with its notes, and the notes about the site.
 */
const gatherSettingRows = (
  settings: readonly IndexerDefinitionSetting[],
): {
  rows: { setting: IndexerDefinitionSetting; notes: string[] }[];
  general: string[];
} => {
  const rows: { setting: IndexerDefinitionSetting; notes: string[] }[] = [];
  const general: string[] = [];

  for (const setting of settings) {
    if (setting.kind !== 'info') {
      rows.push({ setting, notes: [] });

      continue;
    }

    if (setting.detail === null || setting.detail.trim() === '') {
      continue;
    }

    const before = rows.at(-1);

    if (setting.label !== setting.name && before !== undefined) {
      before.notes.push(setting.detail);
    } else {
      general.push(setting.detail);
    }
  }

  return { rows, general };
};

export { gatherSettingRows };
