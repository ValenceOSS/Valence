const DAY_MS = 86_400_000;

/**
 * The days running up to and including one, oldest first, each written as a date.
 *
 * @param day - The last day, such as `2026-12-15`.
 * @param count - How many days.
 * @returns The days.
 */
const daysEndingOn = (day: string, count: number): string[] => {
  const end = Date.parse(`${day}T00:00:00.000Z`);

  return Array.from({ length: count }, (_, index) =>
    new Date(end - (count - 1 - index) * DAY_MS).toISOString().slice(0, 10),
  );
};

export { daysEndingOn };
