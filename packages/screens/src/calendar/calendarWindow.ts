import { LONGEST_CALENDAR_DAYS } from '@ValenceContracts/schemas/ReleaseCalendar';

const DAY_MS = 24 * 60 * 60 * 1000;

const LOOKS_BACK_DAYS = 28;

/**
 * The days the release calendar's timeline spans: four weeks back from today, to see what has just
 * come out, and on from there as far as the calendar reads at once.
 *
 * @param today - Today, as YYYY-MM-DD.
 * @returns The first and last days, as YYYY-MM-DD.
 */
const calendarWindow = (today: string): { from: string; until: string } => {
  const at = Date.parse(`${today}T00:00:00Z`);
  const dayOf = (days: number) => new Date(at + days * DAY_MS).toISOString().slice(0, 10);

  return { from: dayOf(-LOOKS_BACK_DAYS), until: dayOf(LONGEST_CALENDAR_DAYS - LOOKS_BACK_DAYS) };
};

export { calendarWindow };
