import { describeSince } from "@ValenceScreens/components/AdminArea/describeSince";
import { t } from "@ValenceI18n/t";
import type { AdminShare } from "@ValenceContracts/schemas/Share";

const DAY_MS = 86_400_000;

/**
 * Says where a shared link stands: revoked, expired and when, used up, or how long it has left.
 *
 * @param share - The link.
 * @param now - The time to measure from, in milliseconds.
 * @returns What to show in its status column.
 */
const describeShareStatus = (share: AdminShare, now: number): string => {
  if (share.isRevoked) {
    return t("client.sharing.shareStanding.withdrawn");
  }

  if (share.expiresAt !== null && Date.parse(share.expiresAt) <= now) {
    return t("screens.adminArea.sharesPanel.expiredWhen", {
      when: describeSince(share.expiresAt, now),
    });
  }

  if (share.isSpent) {
    return t("screens.adminArea.sharesPanel.allOpensUsed");
  }

  if (share.expiresAt === null) {
    return t("screens.adminArea.sharesPanel.noEndDate");
  }

  const days = Math.ceil((Date.parse(share.expiresAt) - now) / DAY_MS);

  return days <= 1
    ? t("screens.adminArea.sharesPanel.endsToday")
    : t("screens.adminArea.sharesPanel.count.endsInCountDays", { count: days });
};

export { describeShareStatus };
