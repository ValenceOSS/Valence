import type { WaitOption } from "@ValenceScreens/admin/WaitOption";
import { MINUTES_IN } from "@ValenceScreens/admin/MINUTES_IN";
import { unitOfWait } from "@ValenceScreens/admin/unitOfWait";
import { t } from "@ValenceI18n/t";

/**
 * How long Valence waits before giving up on a download, in words: the name of the choice it is
 * where it is one, never where it never gives up, and otherwise the number in the largest unit it
 * is a whole number of, as in 90 minutes or 36 hours.
 *
 * @param minutes - The wait, or null for never.
 * @param choices - The waits that have names of their own, each by its minutes.
 * @returns The wait in words.
 */
const nameOfWait = (minutes: number | null, choices: readonly WaitOption[]): string => {
  if (minutes === null) {
    return t("common.never");
  }

  const named = choices.find((choice) => choice.id === String(minutes))?.label;

  if (named !== undefined) {
    return named;
  }

  const unit = unitOfWait(minutes);
  const count = minutes / MINUTES_IN[unit];

  return unit === "minutes"
    ? t("common.count.minutes", { count })
    : unit === "hours"
      ? t("common.count.hours", { count })
      : t("common.count.days", { count });
};

export { nameOfWait };
