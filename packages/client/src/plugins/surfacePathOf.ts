import { pluginPath } from '@ValenceClient/plugins/pluginPath';
import { SURFACE_ABILITIES } from '@ValenceContracts/constants/SURFACE_ABILITIES';
import type { PluginPlace } from '@ValenceClient/plugins/PluginPlace';

/**
 * Where a plugin's page or panel is drawn from, and acted on, naming what this app can draw so the
 * server leaves out nothing it understands.
 *
 * @param place - The page, or the panel and what it is shown beside.
 * @param isAct - Whether this is where an action is sent rather than where it is read.
 * @returns The path.
 */
const surfacePathOf = (place: PluginPlace, isAct = false): string => {
  const act = isAct ? ['act'] : [];
  const draws = SURFACE_ABILITIES.join(',');

  if (place.kind === 'page') {
    return `${pluginPath(place.pluginId, 'pages', place.pageId, ...act)}?${new URLSearchParams({ draws }).toString()}`;
  }

  const search = new URLSearchParams({ kind: place.on, subject: place.subjectId, draws });

  return `${pluginPath(place.pluginId, 'panels', place.panelId, ...act)}?${search.toString()}`;
};

export { surfacePathOf };
