/**
 * How many whole minutes are left of something, counting a part of a minute as one, so it never
 * says none while it is still on.
 *
 * @param now - The time now, in milliseconds.
 * @param endsAt - When it ends, in milliseconds.
 * @returns The minutes left, at least one.
 */
const minutesLeft = (now: number, endsAt: number): number =>
  Math.max(1, Math.ceil((endsAt - now) / 60_000));

export { minutesLeft };
