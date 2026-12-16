import type { ScreenTimeRules } from '@ValenceContracts/schemas/ScreenTime';

type BedtimeAt = {
  isInWindow: boolean;
  holdsInSeconds: number | null;
  endsInSeconds: number;
};

const DAY_MINUTES = 1440;

/**
 * How many minutes from one minute of the day until the next time the clock reads another, going
 * forward through midnight where it has to.
 *
 * @param from - The minute it is.
 * @param to - The minute looked for.
 * @returns The minutes between, a whole day where they are the same minute.
 */
const minutesUntil = (from: number, to: number): number =>
  ((to - from + DAY_MINUTES - 1) % DAY_MINUTES) + 1;

/**
 * Whether a minute of the day falls within a stretch that may run through midnight, such as a
 * bedtime from half past seven at night until seven the next morning.
 *
 * @param minute - The minute it is.
 * @param from - When the stretch begins.
 * @param until - When it ends, not itself inside it.
 * @returns Whether it is inside.
 */
const isWithin = (minute: number, from: number, until: number): boolean =>
  from < until ? minute >= from && minute < until : minute >= from || minute < until;

/**
 * Where a profile stands with its bedtime at a moment: whether the moment is within its hours, how
 * long until bedtime holds it, counting time given that puts bedtime off, and how long until those
 * hours next end.
 *
 * @param bedtime - The bedtime the owner set, or nothing.
 * @param minuteOfDay - The minute it is on the household's clock.
 * @param secondOfMinute - The second of that minute.
 * @param lateForSeconds - How long bedtime is put off for from now.
 * @returns Where it stands: holding in nought seconds where bedtime holds now, and never where time
 *   given lasts past the end of the hours it would hold in; or nothing with no bedtime.
 */
const bedtimeAt = (
  bedtime: ScreenTimeRules['bedtime'],
  minuteOfDay: number,
  secondOfMinute: number,
  lateForSeconds: number,
): BedtimeAt | null => {
  if (bedtime === null) {
    return null;
  }

  const secondsUntil = (minute: number) => minutesUntil(minuteOfDay, minute) * 60 - secondOfMinute;
  const isInWindow = isWithin(minuteOfDay, bedtime.from, bedtime.until);
  const startsInSeconds = isInWindow ? 0 : secondsUntil(bedtime.from);
  const endsInSeconds = secondsUntil(bedtime.until);
  const holdsInSeconds = Math.max(startsInSeconds, lateForSeconds);

  return {
    isInWindow,
    holdsInSeconds: holdsInSeconds < endsInSeconds ? holdsInSeconds : null,
    endsInSeconds,
  };
};

export type { BedtimeAt };

export { bedtimeAt };
