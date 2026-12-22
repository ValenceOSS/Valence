import type { MediaSummary } from '@ValenceContracts/schemas/Library';
import type { PluginHomeRows } from '@ValenceContracts/schemas/Plugin';
import { say } from '@ValenceI18n/say';

/**
 * The rows plugins add to somebody's front page, each named after its plugin and holding only what
 * is in a library they watch from.
 *
 * @param rows - The rows, as the server answered, or nothing while they are being read.
 * @param watchable - The libraries holding something to watch.
 * @returns The rows to draw.
 */
const rowsFromPlugins = (
  rows: PluginHomeRows['rows'] | undefined,
  watchable: readonly string[],
): { id: string; title: string; items: MediaSummary[] }[] =>
  (rows ?? []).map((one) => ({
    id: `plugin:${one.pluginId}:${one.rowId}`,
    title: say('client.library.useHomeRows.titleFromPluginName', {
      title: one.title,
      pluginName: one.pluginName,
    }),
    items: one.items.filter((media) => watchable.includes(media.libraryId)),
  }));

export { rowsFromPlugins };
