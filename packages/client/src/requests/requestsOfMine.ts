import { isAskedByMe } from '@ValenceContracts/functions/isAskedByMe';
import { isAskedFor } from '@ValenceContracts/functions/isAskedFor';
import type { Me } from '@ValenceContracts/functions/isMyAsk';
import type { MediaRequest } from '@ValenceContracts/schemas/MediaRequest';

const HERE = new Set<MediaRequest['state']>(['available', 'filed']);

/**
 * What the profile looking asked for itself, out of everything the server sent, split into what is
 * still on its way, or stopped short of the library, and what has arrived.
 *
 * @param requests - Every request the server sent, in its order.
 * @param me - Who is looking, or nobody until that is known, who has asked for nothing.
 * @returns Theirs still coming, and theirs in the library.
 */
const requestsOfMine = (
  requests: readonly MediaRequest[],
  me: Me | null,
): { coming: MediaRequest[]; here: MediaRequest[] } => {
  const mine = requests.filter((request) => isAskedFor(request) && isAskedByMe(request, me));

  return {
    coming: mine.filter((request) => !HERE.has(request.state)),
    here: mine.filter((request) => HERE.has(request.state)),
  };
};

export { requestsOfMine };
