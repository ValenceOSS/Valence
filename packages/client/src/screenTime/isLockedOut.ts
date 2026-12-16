import type { ScreenTimeStanding } from '@ValenceContracts/schemas/ScreenTime';

/**
 * Whether a profile's screen time keeps it from everything for now: its time is up for the day, or
 * it is bedtime. Something being let finish does not, since it may still be watched to its end.
 *
 * @param standing - Where it stands, or nothing where that is not known.
 * @returns Whether it is kept out.
 */
const isLockedOut = (standing: ScreenTimeStanding | null | undefined): boolean =>
  standing?.state === 'up' || standing?.state === 'bedtime';

export { isLockedOut };
