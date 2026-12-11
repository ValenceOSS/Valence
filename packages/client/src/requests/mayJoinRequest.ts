import type { Me } from '@ValenceContracts/functions/isMyAsk';
import { mayJoinTheRequest } from '@ValenceClient/requests/mayJoinTheRequest';
import type { CatalogueStanding } from '@ValenceContracts/schemas/CatalogueTitle';

/**
 * Whether whoever is looking can want a title too: somebody else asked for it, they did not, and it
 * has not been declined.
 *
 * @param standing - Where the title stands.
 * @param me - Whoever is looking, as their account and profile.
 * @returns Whether to offer it.
 */
const mayJoinRequest = (standing: CatalogueStanding, me: Me | null): boolean =>
  standing.status === 'requested' && mayJoinTheRequest(standing, me);

export { mayJoinRequest };
