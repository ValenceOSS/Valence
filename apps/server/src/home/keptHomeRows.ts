import { isKeptOnHome } from '@ValenceServer/home/isKeptOnHome';
import type { HomePreferences } from '@ValenceContracts/schemas/HomePreferences';
import type { PluginHomeRows } from '@ValenceContracts/schemas/Plugin';

/**
 * Plugins' home rows without what the profile keeps off its home page, leaving out a row that is
 * then empty.
 *
 * @param rows - The plugins' rows.
 * @param homeLeavesOut - What the profile keeps off its home page.
 * @returns The rows still with something to show.
 */
const keptHomeRows = (
  rows: PluginHomeRows['rows'],
  homeLeavesOut: HomePreferences | undefined,
): PluginHomeRows['rows'] =>
  rows.flatMap((row) => {
    const items = row.items.filter((item) => isKeptOnHome(item, homeLeavesOut));

    return items.length === 0 ? [] : [{ ...row, items }];
  });

export { keptHomeRows };
