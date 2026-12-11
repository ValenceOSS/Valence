import type { EpisodeOnTheWay } from '@ValenceContracts/schemas/CatalogueTitle';
import { say } from '@ValenceI18n/say';

/**
 * What to call how far an episode somebody asked for has got, in the same words as a request
 * anywhere else.
 *
 * @param state - How far it has got.
 * @returns Its name.
 */
const nameEpisodeOnTheWay = (state: EpisodeOnTheWay['state']): string =>
  state === 'awaitingApproval'
    ? say('client.requests.nameTheStanding.waitingForApproval')
    : state === 'requested'
      ? say('common.requested')
      : say('common.downloading');

export { nameEpisodeOnTheWay };
