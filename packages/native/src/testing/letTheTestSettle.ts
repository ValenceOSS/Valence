const realSetTimeout = globalThis.setTimeout;

const ROUNDS = 3;

type Act = (step: () => Promise<void>) => Promise<void>;

/**
 * Lets whatever a test's last step set off and is already due, such as a timer, an animation's end or an answer from a cache, finish inside `act` before the test is torn down and judged, on the clock that was there when this loaded so a test's fake clock is left alone.
 *
 * @param act - The `act` of the app's own Testing Library, the one its tests render with.
 */
const letTheTestSettle = async (act: Act): Promise<void> => {
  await act(async () => {
    for (let round = 0; round < ROUNDS; round += 1) {
      await new Promise<void>((resolve) => {
        realSetTimeout(resolve, 0);
      });
    }
  });
};

export { letTheTestSettle };
