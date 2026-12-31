import { describe, expect, it } from "vitest";
import { SOLVER_NOT_USED } from "@ValenceContracts/schemas/Requests";
import { createSolverWatch } from "@ValenceRequests/solver/createSolverWatch";

const NOW = Date.parse("2026-09-28T12:00:00.000Z");

const A_REQUEST = { url: "https://site.test/", method: "GET" as const, body: null, headers: {} };

const A_SOLUTION = {
  url: "https://site.test/",
  status: 200,
  headers: {},
  bytes: Buffer.from("page"),
  cookies: {},
  userAgent: "Firefox",
};

const ELSEWHERE = { ...A_REQUEST, url: "https://other.test/search?q=a" };

const AN_HOUR = 60 * 60 * 1000;

/**
 * A watched solver that only fails on the sites given, with a clock that can be moved on.
 *
 * @returns The watch, its solver, the sites that fail, and what moves the clock.
 */
const aWatchedSolver = () => {
  const failing = new Set<string>();
  let at = NOW;
  const watch = createSolverWatch({
    isRunning: () => true,
    runningFor: () => 60_000,
    sites: () => 2,
    now: () => at,
  });
  const solver = watch.watching({
    fetch: ({ url }) =>
      failing.has(new URL(url).hostname)
        ? Promise.reject(new Error(`Timed out on ${new URL(url).hostname}`))
        : Promise.resolve(A_SOLUTION),
  });

  return {
    watch,
    failing,
    ask: async (request: typeof A_REQUEST) => {
      await solver.fetch(request, {}, "search").catch(() => null);
    },
    later: (ms: number) => {
      at += ms;
    },
  };
};

/**
 * A watch over a browser that is up or not, as told.
 *
 * @param isRunning - Whether the browser is up.
 * @returns The watch.
 */
const aWatch = (isRunning = false) =>
  createSolverWatch({
    isRunning: () => isRunning,
    runningFor: () => 60_000,
    sites: () => 2,
    now: () => NOW,
  });

describe("createSolverWatch", () => {
  it("says nothing has happened before anything asks for the browser", () => {
    expect(aWatch().current()).toEqual(SOLVER_NOT_USED);
  });

  it("says how long the browser has been up and how many sites it has open", () => {
    expect(aWatch(true).current()).toMatchObject({
      isRunning: true,
      sites: 2,
      runningSince: "2026-09-28T11:59:00.000Z",
    });
  });

  it("counts a request that got through", async () => {
    const watch = aWatch();
    const solver = watch.watching({ fetch: () => Promise.resolve(A_SOLUTION) });

    await expect(solver.fetch(A_REQUEST, {}, "search")).resolves.toBe(A_SOLUTION);

    expect(watch.current()).toMatchObject({
      passed: 1,
      failed: 0,
      lastPassedAt: "2026-09-28T12:00:00.000Z",
    });
  });

  it("counts a request that failed, and keeps why", async () => {
    const watch = aWatch();
    const solver = watch.watching({
      fetch: () => Promise.reject(new Error("Timed out at the check")),
    });

    await expect(solver.fetch(A_REQUEST, {}, "search")).rejects.toThrow("Timed out at the check");

    expect(watch.current()).toMatchObject({
      failed: 1,
      lastFailedAt: "2026-09-28T12:00:00.000Z",
      lastFailedSite: "site.test",
      problem: "Timed out at the check",
    });
  });

  it("still names the site that fails while another gets through", async () => {
    const { watch, failing, ask, later } = aWatchedSolver();

    failing.add("site.test");
    await ask(A_REQUEST);
    later(60_000);
    await ask(ELSEWHERE);

    expect(watch.current()).toMatchObject({
      lastPassedAt: "2026-09-28T12:01:00.000Z",
      lastFailedAt: "2026-09-28T12:00:00.000Z",
      lastFailedSite: "site.test",
      problem: "Timed out on site.test",
    });
  });

  it("forgets a site’s failure once that site gets through", async () => {
    const { watch, failing, ask } = aWatchedSolver();

    failing.add("site.test");
    await ask(A_REQUEST);
    failing.clear();
    await ask(A_REQUEST);

    expect(watch.current()).toMatchObject({
      failed: 1,
      lastFailedAt: null,
      lastFailedSite: null,
      problem: null,
    });
  });

  it("names whichever site failed last, and goes back to the other when that one recovers", async () => {
    const { watch, failing, ask, later } = aWatchedSolver();

    failing.add("site.test").add("other.test");
    await ask(A_REQUEST);
    await ask(ELSEWHERE);
    later(60_000);
    await ask(A_REQUEST);

    expect(watch.current().lastFailedSite).toBe("site.test");

    failing.delete("site.test");
    await ask(A_REQUEST);

    expect(watch.current().lastFailedSite).toBe("other.test");
  });

  it("forgets a failure after a day", async () => {
    const { watch, failing, ask, later } = aWatchedSolver();

    failing.add("site.test");
    await ask(A_REQUEST);
    later(24 * AN_HOUR);

    expect(watch.current().lastFailedSite).toBe("site.test");

    later(1);

    expect(watch.current().lastFailedSite).toBeNull();
  });

  it("keeps why the browser would not start, until it next does", async () => {
    const watch = aWatch();
    let works = false;
    const launch = watch.starting(() =>
      works ? Promise.resolve("browser") : Promise.reject(new Error("No browser installed")),
    );

    await expect(launch()).rejects.toThrow("No browser installed");

    expect(watch.current().startProblem).toEqual("No browser installed");

    works = true;
    await launch();

    expect(watch.current().startProblem).toBeNull();
  });
});
