/**
 * A minute of the day as a clock time the viewer reads, such as `07:00`, in their own locale.
 *
 * @param minuteOfDay - Minutes since midnight.
 * @returns The time.
 */
const clockTimeOf = (minuteOfDay: number): string =>
  new Date(2000, 0, 1, Math.floor(minuteOfDay / 60), minuteOfDay % 60).toLocaleTimeString(
    undefined,
    { hour: '2-digit', minute: '2-digit' },
  );

export { clockTimeOf };
