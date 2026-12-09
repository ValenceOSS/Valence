import type { EpisodeOnTheWay } from '@ValenceContracts/schemas/CatalogueTitle';
import type { MediaRequest, RequestItemState } from '@ValenceContracts/schemas/MediaRequest';

const ASKED: ReadonlySet<RequestItemState> = new Set(['waiting', 'wanted', 'searching', 'chosen']);

const COMING: ReadonlySet<RequestItemState> = new Set(['downloading', 'filing', 'filed']);

/**
 * The episodes of a series that are on their way because somebody asked for them, and how far each
 * has got: waiting for somebody to approve the request, asked for and still being looked for, or
 * downloading. Nothing is on its way from a request that was refused, nor any episode nobody asked
 * for, nor one already in the library or given up on.
 *
 * @param request - The request for the series, where there is one.
 * @returns Each episode on its way.
 */
const episodesOnTheWay = (request: MediaRequest | undefined): EpisodeOnTheWay[] => {
  if (request === undefined || request.kind !== 'series' || request.approval === 'refused') {
    return [];
  }

  return request.items.flatMap((item): EpisodeOnTheWay[] => {
    if (item.season === null || item.episode === null) {
      return [];
    }

    const state: EpisodeOnTheWay['state'] | null = COMING.has(item.state)
      ? 'downloading'
      : !item.isFollowed || !ASKED.has(item.state)
        ? null
        : request.approval === 'awaiting'
          ? 'awaitingApproval'
          : 'requested';

    return state === null ? [] : [{ season: item.season, episode: item.episode, state }];
  });
};

export { episodesOnTheWay };
