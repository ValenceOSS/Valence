import { episodeOnTheWayOf } from '@ValenceClient/requests/episodeOnTheWayOf';
import type { ASeasonRow } from '@ValenceClient/library/laySeasonsOut';
import type { EpisodeOnTheWay } from '@ValenceContracts/schemas/CatalogueTitle';

/**
 * Whether a season showing has episodes left to ask for: missing from every library, aired, and
 * not on their way already.
 *
 * @param rows - The season's rows.
 * @param onTheWay - The show's episodes somebody asked for.
 * @param season - The season showing, where it has a number.
 * @returns Whether to offer to ask for the rest.
 */
const hasEpisodesToAskFor = (
  rows: readonly Pick<ASeasonRow, 'at' | 'episode' | 'hasAired'>[],
  onTheWay: readonly EpisodeOnTheWay[],
  season: number | null,
): boolean =>
  rows.some(
    ({ at, episode, hasAired }) =>
      episode === null && hasAired && episodeOnTheWayOf(onTheWay, season, at) === null,
  );

export { hasEpisodesToAskFor };
