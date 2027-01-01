const EXIT_CODES = { SIGTERM: 143, SIGINT: 130 } as const;

const FINISHES_WITHIN_MS = 5000;

type ExitSignal = keyof typeof EXIT_CODES;

type Leaving = {
  once: (signal: ExitSignal, listener: () => void) => void;
  exit: (code: number) => void;
};

/**
 * Lets the server finish what it has to before a signal stops it, waiting five seconds at most.
 *
 * @param finish - What to do before leaving.
 * @param leaving - The process, which a test replaces.
 */
const finishBeforeExit = (finish: () => Promise<void>, leaving: Leaving = process): void => {
  let isLeaving = false;

  const leaveOn = (signal: ExitSignal): void => {
    leaving.once(signal, () => {
      const leave = (): void => {
        leaving.exit(EXIT_CODES[signal]);
      };

      if (isLeaving) {
        leave();

        return;
      }

      isLeaving = true;

      const giveUp = setTimeout(leave, FINISHES_WITHIN_MS);

      void finish()
        .catch(() => undefined)
        .then(() => {
          clearTimeout(giveUp);
          leave();
        });
    });
  };

  leaveOn("SIGTERM");
  leaveOn("SIGINT");
};

export type { Leaving };

export { FINISHES_WITHIN_MS, finishBeforeExit };
