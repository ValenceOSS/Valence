const CLOSE_LENGTH = 0.03;

/**
 * Whether two readings of a title last as long as each other, near enough that chapter times read
 * from one line up with the other.
 *
 * @param seconds - How long the files last, where known.
 * @param other - How long the other lasts, where known.
 * @returns Whether they agree.
 */
const lastsAsLong = (seconds: number | null, other: number | null): boolean =>
  seconds !== null &&
  seconds > 0 &&
  other !== null &&
  Math.abs(seconds - other) / seconds <= CLOSE_LENGTH;

export { lastsAsLong };
