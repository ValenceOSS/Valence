import type { ScreenTimeStanding } from '@ValenceContracts/schemas/ScreenTime';

const COUNTING_READ_EVERY_MS = 60_000;

const NEVER_SOONER_MS = 5_000;

/**
 * How long to wait before asking again where the profile watching stands with its screen time: once
 * a minute while it runs down, or when it next changes where that is sooner, and not on its own at
 * all for a profile with no rules.
 *
 * @param standing - Where it last stood, where that is known.
 * @returns The wait, or false for none.
 */
const readAgainAfterMs = (standing: ScreenTimeStanding | undefined): number | false => {
  const until = standing?.secondsUntilChange ?? null;

  return until === null
    ? false
    : Math.max(NEVER_SOONER_MS, Math.min(until * 1000, COUNTING_READ_EVERY_MS));
};

export { readAgainAfterMs };
