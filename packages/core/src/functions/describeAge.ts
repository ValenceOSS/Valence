import { t } from "@ValenceI18n/t";

const MINUTE = 60_000;

const HOUR = 60 * MINUTE;

const DAY = 24 * HOUR;

/**
 * Says how old something is the way a list of releases reads it — minutes for what was posted a
 * moment ago, days for most things, and months or years for what has been about a while.
 *
 * @param when - When it was posted.
 * @param nowMs - The time now.
 * @returns How old it is, or null where the moment cannot be read.
 */
const describeAge = (when: string, nowMs: number): string | null => {
  const at = Date.parse(when);

  if (Number.isNaN(at)) {
    return null;
  }

  const age = Math.max(nowMs - at, 0);

  if (age < HOUR) {
    return t("common.count.minutes", { count: Math.max(Math.floor(age / MINUTE), 1) });
  }

  if (age < DAY) {
    return t("common.count.hours", { count: Math.floor(age / HOUR) });
  }

  if (age < 60 * DAY) {
    return t("common.count.days", { count: Math.floor(age / DAY) });
  }

  if (age < 730 * DAY) {
    return t("common.count.months", { count: Math.floor(age / (30 * DAY)) });
  }

  return t("common.count.years", { count: Math.floor(age / (365 * DAY)) });
};

export { describeAge };
