import { MINUTE_MS } from "@ValenceCore/tokens/MINUTE_MS";

const HALF_HOUR_MS = 30 * MINUTE_MS;

const MINUTES_IN = 5;

/**
 * Sets the clock five minutes into a half hour and lets it run on from there, so a test of the live
 * TV guide, which is asked for from the half hour now, cannot have that half hour change under it.
 *
 * @returns Puts the clock back.
 */
const startInsideAHalfHour = (): (() => void) => {
  const realNow = Date.now.bind(Date);
  const began = realNow();
  const shift = Math.floor(began / HALF_HOUR_MS) * HALF_HOUR_MS + MINUTES_IN * MINUTE_MS - began;
  const clock = jest.spyOn(Date, "now").mockImplementation(() => realNow() + shift);

  return () => {
    clock.mockRestore();
  };
};

export { startInsideAHalfHour };
