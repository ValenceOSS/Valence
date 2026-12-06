type FailureLog = {
  failed: (call: string, why: string, line: string) => void;
  answered: (call: string, asked: string) => void;
};

const MOST_REMEMBERED = 1000;

/**
 * Keeps a service's failures from filling the log while it stays down: a call that fails is logged
 * the first time, and again only when it fails another way, and once it is answered again that is
 * logged too. A download client that is switched off is asked every few seconds, and each of those
 * would otherwise leave the same line. Some indexers search by path, so the oldest failure is
 * forgotten once a thousand are kept.
 *
 * @param print - Where a line goes.
 * @returns What hears each failure, with the line it would leave, and each answer, with who was
 *   asked and what, by the call it was.
 */
const createFailureLog = (print: (line: string) => void): FailureLog => {
  const failing = new Map<string, string>();

  return {
    failed: (call, why, line) => {
      if (failing.get(call) === why) {
        return;
      }

      failing.delete(call);
      failing.set(call, why);

      if (failing.size > MOST_REMEMBERED) {
        failing.delete(failing.keys().next().value ?? call);
      }

      print(line);
    },
    answered: (call, asked) => {
      if (failing.delete(call)) {
        print(`${asked} answers again.`);
      }
    },
  };
};

export type { FailureLog };

export { createFailureLog };
