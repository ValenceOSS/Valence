import { t } from "@ValenceI18n/t";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/**
 * Says how long ago something happened in words rather than as a timestamp, since on an
 * administration page the useful question is nearly always how long it has been rather than when
 * exactly it was.
 *
 * @param at When it happened, or null if it never has.
 * @param now What to measure against.
 */
const describeSince = (at: string | null, now: number): string => {
  if (at === null) {
    return t("screens.adminArea.describeSince.never");
  }

  const then = Date.parse(at);

  if (Number.isNaN(then)) {
    return t("screens.adminArea.describeSince.never");
  }

  const elapsed = now - then;

  if (elapsed < MINUTE) {
    return t("screens.adminArea.describeSince.justNow");
  }

  if (elapsed < HOUR) {
    return t("screens.adminArea.describeSince.minutesAgo", { count: Math.floor(elapsed / MINUTE) });
  }

  if (elapsed < DAY) {
    return t("screens.adminArea.describeSince.hoursAgo", { count: Math.floor(elapsed / HOUR) });
  }

  return t("screens.adminArea.describeSince.daysAgo", { count: Math.floor(elapsed / DAY) });
};

export { describeSince };
