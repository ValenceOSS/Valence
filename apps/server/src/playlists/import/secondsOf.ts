const LONGEST_SECONDS = 24 * 60 * 60;

/**
 * A song's length in whole seconds, from what a list gave for it, or nothing where it gave none or
 * gave nonsense, such as nought, a negative, or longer than a day.
 *
 * @param given - The length as the list gives it.
 * @param perSecond - How many of the list's units make a second: 1000 for milliseconds.
 * @returns Its length in seconds, or nothing.
 */
const secondsOf = (given: number | null | undefined, perSecond = 1): number | undefined => {
  if (given === null || given === undefined || !Number.isFinite(given)) {
    return undefined;
  }

  const seconds = Math.round(given / perSecond);

  return seconds > 0 && seconds <= LONGEST_SECONDS ? seconds : undefined;
};

export { secondsOf };
