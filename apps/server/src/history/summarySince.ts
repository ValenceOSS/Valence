import type { HistorySummaryRange } from '@ValenceContracts/schemas/HistorySummary';

const DAYS: Readonly<Record<Exclude<HistorySummaryRange, 'all'>, number>> = {
  week: 7,
  month: 30,
  year: 365,
};

const DAY_MS = 86_400_000;

/**
 * Works out where a summary of somebody's history starts: a week, a month or a year before now,
 * or nowhere at all for all time.
 *
 * @param range - How far back to sum up.
 * @param now - The moment it is asked.
 * @returns The earliest moment counted, or null for all time.
 */
const summarySince = (range: HistorySummaryRange, now: Date): Date | null =>
  range === 'all' ? null : new Date(now.getTime() - DAYS[range] * DAY_MS);

export { summarySince };
