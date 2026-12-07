import { saying } from '@ValenceI18n/saying';
import type { MediaRequest, RequestItem } from '@ValenceContracts/schemas/MediaRequest';

const LEFT_THE_LIBRARY = saying('common.noLongerInTheLibrary').code;

/**
 * Whether an episode is part of what a request is waiting on: one it follows, in a season that has
 * begun to air, that was not given up on — an episode that failed only because it left the library,
 * as every one does when its series is deleted, is still waited for, so a series put back a few
 * episodes at a time is not taken as whole at the first of them. A season none of which has aired
 * yet is one a request follows for later, not one it is waiting on now.
 *
 * @param item - The episode.
 * @param begun - The seasons with at least one followed episode out.
 * @returns Whether the request is not whole until it is here.
 */
const isAwaited = (item: RequestItem, begun: ReadonlySet<number | null>): boolean =>
  item.isFollowed &&
  begun.has(item.season) &&
  (item.state !== 'failed' || item.problem?.code === LEFT_THE_LIBRARY);

/**
 * Whether everything a request asked for is in the library: for a series, at least one episode,
 * and every followed episode of every season that has begun to air, including those still to air,
 * so a season half out is not ready until its last episode is, and leaving out any it gave up on;
 * for anything else, whatever arrived is the whole of it.
 *
 * @param request - The request, as it stands after something arrived.
 * @returns Whether it is all here, and so worth saying so.
 */
const isAllHere = (request: Pick<MediaRequest, 'kind' | 'items'>): boolean => {
  if (request.kind !== 'series') {
    return true;
  }

  const begun = new Set(
    request.items
      .filter((item) => item.isFollowed && item.state !== 'waiting')
      .map((item) => item.season),
  );

  return (
    request.items.some((item) => item.state === 'available') &&
    request.items
      .filter((item) => isAwaited(item, begun))
      .every((item) => item.state === 'available')
  );
};

export { isAllHere };
