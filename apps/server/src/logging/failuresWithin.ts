const DEPTH = 4;

/**
 * Finds the failure underneath one, whether it was given as a cause or gathered with others.
 *
 * An address that resolves several ways is tried several ways, and the failures arrive gathered in
 * an AggregateError, which carries no message of its own and holds every attempt in `errors`
 * instead of in `cause`.
 *
 * @param error - The failure to look beneath.
 * @returns What it was caused by, or null where it says nothing further.
 */
const beneath = (error: Error): Error | null => {
  if (error.cause instanceof Error) {
    return error.cause;
  }

  if (error instanceof AggregateError) {
    return error.errors.find((gathered) => gathered instanceof Error) ?? null;
  }

  return null;
};

/**
 * Lists a failure and the failures beneath it, outermost first, a few deep. Node reports every
 * network fault as "fetch failed" and puts what actually happened in the cause beneath it, so
 * whatever reads a failure reads this chain rather than its top.
 *
 * @param error - What was thrown.
 * @returns It and what it was caused by.
 */
const failuresWithin = (error: Error): Error[] => {
  const within: Error[] = [];
  let held: Error | null = error;

  while (within.length < DEPTH && held !== null) {
    within.push(held);
    held = beneath(held);
  }

  return within;
};

export { failuresWithin };
