import { t } from '@ValenceI18n/t';
import type { AdminShare } from '@ValenceContracts/schemas/Share';

/**
 * Says how often a shared link has been opened, against its allowance where it has one.
 *
 * @param share - The link.
 * @returns Such as "2 of 5", "Never", "Once" or "4 times".
 */
const describeShareOpens = (share: AdminShare): string => {
  if (share.viewCap !== null) {
    return t('common.doneOfTotal', {
      done: share.views.toString(),
      total: share.viewCap.toString(),
    });
  }

  if (share.views === 0) {
    return t('common.never');
  }

  return share.views === 1
    ? t('screens.adminArea.sharesPanel.once')
    : t('common.count.times', { count: share.views });
};

export { describeShareOpens };
