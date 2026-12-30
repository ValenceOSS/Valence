import { t } from "@ValenceI18n/t";

/**
 * Writes a number of hours as a person says it: "48 min", "1 h 20 min", "12 h".
 *
 * @param hours - The hours, not necessarily whole.
 * @returns The time in words.
 */
const hoursInWords = (hours: number): string => {
  const minutes = Math.round(hours * 60);

  if (minutes < 60) {
    return t("common.count.minutesShort", { count: minutes });
  }

  const whole = Math.floor(minutes / 60);
  const left = minutes % 60;

  return left === 0
    ? t("common.count.hoursShort", { count: whole })
    : t("client.books.describeLength.hoursHOverMin", {
        hours: whole.toString(),
        over: left.toString(),
      });
};

export { hoursInWords };
