import type { DayParts } from "@ValenceLabs/core/components/ReleaseTimeline/ReleaseTimeline.types";

/**
 * Days written the reader's way, in the parts a timeline's ruler shows, each format made once and
 * used for every day.
 *
 * @param days - The days, as YYYY-MM-DD.
 * @param locale - Whose way to write them, or the reader's own.
 * @returns Each day's weekday letter, number, month, the whole of it, and where it falls in the week.
 */
const dayPartsOf = (days: readonly string[], locale?: string): DayParts[] => {
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" });
  const weekday = format({ weekday: "narrow" });
  const number = format({ day: "numeric" });
  const month = format({ month: "long" });
  const monthAndYear = format({ month: "long", year: "numeric" });
  const whole = format({ weekday: "long", day: "numeric", month: "long" });

  return days.map((date) => {
    const day = new Date(`${date}T00:00:00Z`);
    const inWeek = day.getUTCDay();

    return {
      weekday: weekday.format(day),
      number: number.format(day),
      month: (date.slice(5, 7) === "01" ? monthAndYear : month).format(day),
      whole: whole.format(day),
      isWeekend: inWeek === 0 || inWeek === 6,
      isMonday: inWeek === 1,
    };
  });
};

export { dayPartsOf };
