import { IndexerFailure } from "@ValenceRequests/indexers/IndexerFailure";
import type { Message } from "@ValenceI18n/MessageSchema";
import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import type { RequestsSolver } from "@ValenceContracts/schemas/Requests";
import type { Solver } from "@ValenceRequests/solver/createSolver";

type Failure = { at: number; problem: Message };

type CreateSolverWatchOptions = {
  isRunning: () => boolean;
  runningFor: () => number;
  sites: () => number;
  now?: () => number;
};

const FAILURE_COUNTS_MS = 24 * 60 * 60 * 1000;

/**
 * Puts what went wrong in words somebody can be shown.
 *
 * @param cause - What was thrown.
 * @returns The problem.
 */
const problemOf = (cause: Error | string): Message =>
  cause instanceof IndexerFailure
    ? cause.translatable
    : verbatimMessage(cause instanceof Error ? cause.message : cause);

/**
 * Keeps the last word on the browser that gets past Cloudflare's check: whether it is running, how
 * many sites it has open, how its requests have gone since the service started, and why it last
 * failed to start. The browser opens only when a site asks for it and closes when none has for a
 * while, so not running is not a fault; failing to start is.
 *
 * A failure is kept for the site it was on, until that site gets through or a day has passed, so
 * one site that keeps failing is still named while the others get through.
 *
 * @param isRunning - Whether the browser is up now.
 * @param runningFor - How long it has been up, in milliseconds.
 * @param sites - How many sites it has open.
 * @param now - The clock.
 * @returns The watch: wrap the launch in `starting`, the solver in `watching`, and read `current`.
 */
const createSolverWatch = ({
  isRunning,
  runningFor,
  sites,
  now = Date.now,
}: CreateSolverWatchOptions) => {
  let passed = 0;
  let failed = 0;
  let lastPassedAt: number | null = null;
  const failures = new Map<string, Failure>();
  let startProblem: Message | null = null;

  const starting =
    <T>(launch: () => Promise<T>) =>
    async (): Promise<T> => {
      try {
        const browser = await launch();

        startProblem = null;

        return browser;
      } catch (cause) {
        startProblem = problemOf(cause instanceof Error ? cause : String(cause));

        throw cause;
      }
    };

  const watching = (solver: Solver): Solver => ({
    fetch: async (request, cookies, session) => {
      const site = new URL(request.url).hostname;

      try {
        const solution = await solver.fetch(request, cookies, session);

        passed += 1;
        lastPassedAt = now();
        failures.delete(site);

        return solution;
      } catch (cause) {
        failed += 1;
        failures.delete(site);
        failures.set(site, {
          at: now(),
          problem: problemOf(cause instanceof Error ? cause : String(cause)),
        });

        throw cause;
      }
    },
  });

  const lastFailure = (): (Failure & { site: string }) | null => {
    for (const [site, { at }] of failures) {
      if (now() - at > FAILURE_COUNTS_MS) {
        failures.delete(site);
      }
    }

    const last = [...failures].at(-1);

    return last === undefined ? null : { site: last[0], ...last[1] };
  };

  const current = (): RequestsSolver => {
    const running = isRunning();
    const failure = lastFailure();

    return {
      isRunning: running,
      sites: running ? sites() : 0,
      runningSince: running ? new Date(now() - runningFor()).toISOString() : null,
      passed,
      failed,
      lastPassedAt: lastPassedAt === null ? null : new Date(lastPassedAt).toISOString(),
      lastFailedAt: failure === null ? null : new Date(failure.at).toISOString(),
      lastFailedSite: failure?.site ?? null,
      problem: failure?.problem ?? null,
      startProblem,
    };
  };

  return { starting, watching, current };
};

type SolverWatch = ReturnType<typeof createSolverWatch>;

export type { SolverWatch };

export { createSolverWatch };
