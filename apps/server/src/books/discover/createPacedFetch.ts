type PacedFetchOptions = {
  burst: number;
  everyMs: number;
  now?: () => number;
  wait?: (ms: number) => Promise<void>;
};

/**
 * A fetch that keeps to a service's rate limit, letting a few requests through at once and then
 * one each time a gap passes, the rest waiting their turn in the order they were made, so a long
 * run of requests never asks faster than the service allows.
 *
 * @param inner - The fetch to pace.
 * @param burst - How many requests may go at once after a quiet spell.
 * @param everyMs - How often another request may go once those are spent.
 * @param now - The clock, in milliseconds.
 * @param wait - How to wait, for a test.
 * @returns The paced fetch.
 */
const createPacedFetch = (
  inner: typeof fetch,
  {
    burst,
    everyMs,
    now = Date.now,
    wait = async (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  }: PacedFetchOptions,
): typeof fetch => {
  let tokens = burst;
  let filledAt = now();
  let line: Promise<void> = Promise.resolve();

  const refill = () => {
    const at = now();

    tokens = Math.min(burst, tokens + (at - filledAt) / everyMs);
    filledAt = at;
  };

  const take = async () => {
    refill();

    if (tokens < 1) {
      await wait(Math.ceil((1 - tokens) * everyMs));
      refill();
    }

    tokens -= 1;
  };

  return async (input, init) => {
    const turn = line.then(take);

    line = turn;
    await turn;

    return inner(input, init);
  };
};

export { createPacedFetch };
