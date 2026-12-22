import type { DayParts } from './ReleaseTimeline.types';

/**
 * A day written the reader's way, in the parts a timeline's ruler shows.
 *
 * @param date - The day, as YYYY-MM-DD.
 * @param locale - Whose way to write it, or the reader's own.
 * @returns Its weekday's letter, its number, its month, the whole of it, and where it falls in the week.
 */
const dayParts = (date: string, locale?: string): DayParts => {
  const day = new Date(`${date}T00:00:00Z`);
  const said = (options: Intl.DateTimeFormatOptions) =>
    day.toLocaleDateString(locale, { ...options, timeZone: 'UTC' });
  const weekday = day.getUTCDay();

  return {
    weekday: said({ weekday: 'narrow' }),
    number: said({ day: 'numeric' }),
    month: said({ month: 'long', ...(date.slice(5, 7) === '01' ? { year: 'numeric' } : {}) }),
    whole: said({ weekday: 'long', day: 'numeric', month: 'long' }),
    isWeekend: weekday === 0 || weekday === 6,
    isMonday: weekday === 1,
  };
};

export { dayParts };
