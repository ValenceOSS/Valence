/**
 * A moment as an Xtream provider's catch-up addresses write it: to the minute, in the provider's own
 * time zone, as `YYYY-MM-DD:HH-MM`. A time zone the provider names wrongly is read as UTC, the
 * likeliest clock for a server that cannot name its own.
 *
 * @param at - The moment.
 * @param timezone - The provider's time zone, such as `Europe/London`.
 * @returns The moment as the provider writes it.
 */
const xtreamClockOf = (at: Date, timezone: string): string => {
  const formatOf = (zone: string) =>
    new Intl.DateTimeFormat('en-GB', {
      timeZone: zone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    });
  let format: Intl.DateTimeFormat;

  try {
    format = formatOf(timezone);
  } catch {
    format = formatOf('UTC');
  }

  const parts = new Map(format.formatToParts(at).map((part) => [part.type, part.value]));

  return `${parts.get('year') ?? ''}-${parts.get('month') ?? ''}-${parts.get('day') ?? ''}:${parts.get('hour') ?? ''}-${parts.get('minute') ?? ''}`;
};

export { xtreamClockOf };
