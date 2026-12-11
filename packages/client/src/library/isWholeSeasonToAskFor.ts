import { episodeOnTheWayOf } from '@ValenceClient/requests/episodeOnTheWayOf';
import type { ASeasonRow } from '@ValenceClient/library/laySeasonsOut';
import type { EpisodeOnTheWay } from '@ValenceContracts/schemas/CatalogueTitle';

/**
 * Whether asking for what a season showing is missing asks for all of it: none of its episodes is
 * in a library, and none is on its way already.
 *
 * @param rows - The season's rows.
 * @param onTheWay - The show's episodes somebody asked for.
 * @param season - The season showing, where it has a number.
 * @returns Whether the whole season is still to ask for.
 */
const isWholeSeasonToAskFor = (
  rows: readonly Pick<ASeasonRow, 'at' | 'episode'>[],
  onTheWay: readonly EpisodeOnTheWay[],
  season: number | null,
): boolean =>
  rows.every(
    ({ at, episode }) => episode === null && episodeOnTheWayOf(onTheWay, season, at) === null,
  );

export { isWholeSeasonToAskFor };
