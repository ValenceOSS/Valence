import { episodeOnTheWayOf } from '@ValenceClient/requests/episodeOnTheWayOf';
import type { ASeasonRow } from '@ValenceClient/library/laySeasonsOut';
import type { EpisodeOnTheWay } from '@ValenceContracts/schemas/CatalogueTitle';

/**
 * Whether a season showing has episodes left to ask for: missing from every library, and not on
 * their way already, aired or still to come.
 *
 * @param rows - The season's rows.
 * @param onTheWay - The show's episodes somebody asked for.
 * @param season - The season showing, where it has a number.
 * @returns Whether to offer to ask for the rest.
 */
const hasEpisodesToAskFor = (
  rows: readonly Pick<ASeasonRow, 'at' | 'episode'>[],
  onTheWay: readonly EpisodeOnTheWay[],
  season: number | null,
): boolean =>
  rows.some(
    ({ at, episode }) => episode === null && episodeOnTheWayOf(onTheWay, season, at) === null,
  );

export { hasEpisodesToAskFor };
