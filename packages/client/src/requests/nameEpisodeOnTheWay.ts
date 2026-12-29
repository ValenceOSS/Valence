import type { EpisodeOnTheWay } from '@ValenceContracts/schemas/CatalogueTitle';
import { t } from '@ValenceI18n/t';

/**
 * What to call how far an episode somebody asked for has got, in the same words as a request
 * anywhere else.
 *
 * @param state - How far it has got.
 * @returns Its name.
 */
const nameEpisodeOnTheWay = (state: EpisodeOnTheWay['state']): string =>
  state === 'awaitingApproval'
    ? t('client.requests.nameTheStanding.waitingForApproval')
    : state === 'requested'
      ? t('common.requested')
      : t('common.downloading');

export { nameEpisodeOnTheWay };
