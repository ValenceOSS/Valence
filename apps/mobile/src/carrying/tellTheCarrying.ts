const IS_TOLD = process.env.EXPO_PUBLIC_TELL_CARRYING === '1';

/**
 * Writes a step of carrying something between screens to Metro's log, with the time it happened,
 * where the phone was started with `EXPO_PUBLIC_TELL_CARRYING=1`; otherwise it says nothing.
 *
 * @param what - The step.
 * @param about - What it was about.
 */
const tellTheCarrying = (
  what: string,
  about: Readonly<Record<string, string | number | boolean | null>>,
) => {
  if (!IS_TOLD) {
    return;
  }

  // oxlint-disable-next-line no-console -- the log is the point: it is only written when somebody starts the phone asking for it
  console.log('carrying', Math.round(performance.now()), what, JSON.stringify(about));
};

export { tellTheCarrying };
