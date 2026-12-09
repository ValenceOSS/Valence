import { isMyAsk } from '@ValenceContracts/functions/isMyAsk';
import type { Me } from '@ValenceContracts/functions/isMyAsk';
import type { CatalogueStanding } from '@ValenceContracts/schemas/CatalogueTitle';

/**
 * Whether whoever is looking can add themselves to the request a title has, wherever the title
 * stands: there is one, somebody else asked for it, they did not, and it has not been declined. A
 * series already in the library can have one for the episodes it is still missing.
 *
 * @param standing - Where the title stands.
 * @param me - Whoever is looking, as their account and profile.
 * @returns Whether to offer it.
 */
const mayJoinTheRequest = (standing: CatalogueStanding, me: Me | null): boolean =>
  standing.requestId !== null &&
  standing.requestState !== 'refused' &&
  (standing.askedBy ?? []).length > 0 &&
  me !== null &&
  !(standing.askedBy ?? []).some((asker) => isMyAsk(asker, me));

export { mayJoinTheRequest };
