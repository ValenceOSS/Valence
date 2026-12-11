import { nameTheMonth } from '@ValenceClient/calendar/nameTheMonth';

/**
 * When something came out, as precisely as it is known, in the viewer's own language: the whole
 * day, the month and year, or the year alone.
 *
 * @param day - The day as YYYY-MM-DD, YYYY-MM or YYYY.
 * @param locale - Whose way of writing dates, the viewer's own unless given.
 * @returns How to say it.
 */
const nameTheReleaseDay = (day: string, locale?: string): string =>
  /^\d{4}-\d{2}-\d{2}$/u.test(day)
    ? new Intl.DateTimeFormat(locale, {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
      }).format(new Date(`${day}T00:00:00Z`))
    : /^\d{4}-\d{2}$/u.test(day)
      ? nameTheMonth(day, locale)
      : day.slice(0, 4);

export { nameTheReleaseDay };
