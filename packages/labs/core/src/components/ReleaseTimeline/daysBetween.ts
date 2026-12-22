const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Every day from one to another, both included, written as YYYY-MM-DD.
 *
 * @param from - The first day.
 * @param until - The last day.
 * @returns The days in order, or none where the last comes before the first.
 */
const daysBetween = (from: string, until: string): string[] => {
  const start = Date.parse(`${from}T00:00:00Z`);
  const end = Date.parse(`${until}T00:00:00Z`);

  if (Number.isNaN(start) || Number.isNaN(end) || end < start) {
    return [];
  }

  return Array.from({ length: Math.round((end - start) / DAY_MS) + 1 }, (_, index) =>
    new Date(start + index * DAY_MS).toISOString().slice(0, 10),
  );
};

export { daysBetween };
