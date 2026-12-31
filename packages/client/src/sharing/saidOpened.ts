import type { Share } from "@ValenceContracts/schemas/Share";
import { t } from "@ValenceI18n/t";

/**
 * Says how often a link has been opened, against its allowance where it has one. The plural follows
 * the number the word belongs to — the allowance where there is one, since that is what "times"
 * counts, and the openings where there is not.
 *
 * @param share - The link.
 * @returns The phrase to show.
 */
const saidOpened = (share: Share): string => {
  const opened = share.views.toString();

  if (share.viewCap === null) {
    return t("common.count.times", { count: share.views });
  }

  const cap = share.viewCap.toString();

  return share.viewCap === 1
    ? t("client.sharing.saidOpened.openedOf1Time", { opened })
    : t("client.sharing.saidOpened.openedOfCapTimes", { opened, cap });
};

export { saidOpened };
