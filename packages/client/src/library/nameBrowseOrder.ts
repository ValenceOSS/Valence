import type { BrowseOrder } from '@ValenceClient/library/BrowseOrder';
import { t } from '@ValenceI18n/t';

/**
 * What an order is called wherever somebody chooses one, the same on every client.
 *
 * @param order - The order.
 * @returns Its name.
 */
const nameBrowseOrder = (order: BrowseOrder): string =>
  order === 'added'
    ? t('common.recentlyAdded')
    : order === 'released'
      ? t('common.releaseDate')
      : order === 'title'
        ? t('common.title')
        : order === 'rating'
          ? t('common.rating')
          : t('common.size');

export { nameBrowseOrder };
