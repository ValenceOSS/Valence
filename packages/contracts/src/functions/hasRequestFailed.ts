import { isGoneFromTheLibrary } from '@ValenceContracts/functions/isGoneFromTheLibrary';
import type { MediaRequest } from '@ValenceContracts/schemas/MediaRequest';

/**
 * Whether a request failed and wants looking at: not one whose only failures are titles, episodes
 * or albums that were in the library and have left it, unless the request has a problem of its own.
 *
 * @param request - The request.
 * @returns Whether it counts as failed.
 */
const hasRequestFailed = ({
  state,
  problem,
  items,
}: Pick<MediaRequest, 'state' | 'problem' | 'items'>): boolean =>
  state === 'failed' &&
  ((problem !== null && !isGoneFromTheLibrary({ state, problem })) ||
    !items.some(isGoneFromTheLibrary) ||
    items.some((item) => item.state === 'failed' && !isGoneFromTheLibrary(item)));

export { hasRequestFailed };
