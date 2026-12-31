import { describe, expect, it, vi } from "vitest";
import { createSitePool } from "@ValenceRequests/solver/createSitePool";
import { aSitePage } from "@ValenceRequests/testing/aSitePage";
import { anAnswer } from "@ValenceRequests/testing/anAnswer";
import type { PageAnswer } from "@ValenceRequests/solver/PageAnswerSchema";
import type { Cookie } from "@ValenceRequests/solver/createSiteAgent";
import { createSolver } from "@ValenceRequests/solver/createSolver";

const A_COOKIE: Cookie = {
  name: "cf_clearance",
  value: "yes",
  domain: ".example.org",
  path: "/",
  expires: -1,
  httpOnly: true,
  secure: true,
  sameSite: "None",
};

/**
 * A solver over agents whose tabs play out the script given.
 *
 * @param page - The tab every agent works in.
 * @returns The solver, its pool, the tab, and the agents' cookie setter.
 */
const aSolver = (page = aSitePage()) => {
  const addCookies = vi.fn(() => Promise.resolve());
  const pool = createSitePool({
    open: () =>
      Promise.resolve({
        withPage: <T>(task: (one: typeof page) => Promise<T>) => task(page),
        addCookies,
        cookies: () => Promise.resolve([A_COOKIE]),
        userAgent: () => Promise.resolve("Mozilla/5.0 (X11; Linux x86_64) Firefox/152.0"),
        busy: () => 0,
        isOpen: () => true,
        close: () => Promise.resolve(),
      }),
    most: 4,
    idleMs: 60_000,
    restartMs: 3_600_000,
    upFor: () => 0,
    retire: () => Promise.resolve(),
  });

  return { solver: createSolver({ pool }), pool, page, addCookies };
};

const THE_CHECK = anAnswer({
  status: 403,
  headers: { server: "cloudflare", "content-type": "text/html" },
  body: "<title>Just a moment...</title>",
});

const A_GET = {
  url: "https://example.org/search?q=a",
  method: "GET" as const,
  body: null,
  headers: {},
};

describe("createSolver", () => {
  it("fetches a page with the session’s cookies and says what the site said", async () => {
    const { solver, page, addCookies } = aSolver(
      aSitePage({ answers: [anAnswer({ url: "https://example.org/search?q=a", body: "café" })] }),
    );

    const solution = await solver.fetch(A_GET, { uid: "7" }, "one");

    expect(solution).toEqual({
      url: "https://example.org/search?q=a",
      status: 200,
      headers: { "content-type": "text/html; charset=utf-8" },
      bytes: Buffer.from("café"),
      cookies: { cf_clearance: "yes" },
      userAgent: "Mozilla/5.0 (X11; Linux x86_64) Firefox/152.0",
    });
    expect(addCookies).toHaveBeenCalledWith([{ name: "uid", value: "7" }], "https://example.org");
    expect(page.fetch).toHaveBeenCalledWith(A_GET);
  });

  it("sends a form as a form, leaving the browser’s own headers to the browser", async () => {
    const { solver, page } = aSolver();

    await solver.fetch(
      {
        url: "https://example.org/login",
        method: "POST",
        body: "user=a",
        headers: { "User-Agent": "Other/1.0", Cookie: "a=b", "X-Requested-With": "XMLHttpRequest" },
      },
      {},
      "one",
    );

    expect(page.fetch).toHaveBeenCalledWith({
      url: "https://example.org/login",
      method: "POST",
      body: "user=a",
      headers: {
        "content-type": "application/x-www-form-urlencoded",
        "X-Requested-With": "XMLHttpRequest",
      },
    });
  });

  it("gives each session its own agent on a site, and keeps it for the session", async () => {
    const { solver, pool } = aSolver();

    await solver.fetch(A_GET, {}, "one");
    await solver.fetch({ ...A_GET, url: "https://example.org/other" }, {}, "one");
    await solver.fetch(A_GET, {}, "two");

    expect(pool.has("example.org one")).toBe(true);
    expect(pool.has("example.org two")).toBe(true);
    expect(pool.has("example.org")).toBe(false);
  });

  it("closes the agent of a request that failed, so the next starts from a fresh context", async () => {
    const { pool } = aSolver(aSitePage({ standings: ["blocked"] }));
    const solver = createSolver({ pool });

    await expect(solver.fetch(A_GET, {}, "one")).rejects.toThrow();

    expect(pool.has("example.org one")).toBe(false);
  });

  it("keeps the agent of a request that passed, for the next request of the session", async () => {
    const { solver, pool } = aSolver();

    await solver.fetch(A_GET, {}, "one");

    expect(pool.has("example.org one")).toBe(true);
  });

  it("gives up on a request that runs past its time", async () => {
    const { pool } = aSolver(
      aSitePage({ standings: Array.from({ length: 1000 }, () => "challenged" as const) }),
    );
    const solver = createSolver({ pool, timeoutMs: 5000 });

    vi.useFakeTimers();

    const failing = expect(solver.fetch(A_GET, {}, "one")).rejects.toThrow(
      "Timed out after 5 seconds",
    );

    await vi.advanceTimersByTimeAsync(10_000);
    vi.useRealTimers();
    await failing;
  });

  it("does nothing with a tab that only came once its time had gone", async () => {
    const page = aSitePage();
    const { pool } = aSolver(page);
    const times = [0, 70_000];
    const solver = createSolver({ pool, now: () => times.shift() ?? 70_000 });

    await expect(solver.fetch(A_GET, {}, "one")).rejects.toThrow("Timed out");
    expect(page.visit).not.toHaveBeenCalled();
  });

  it("closes the tab of a request that runs past its time, so it holds nothing up", async () => {
    const page = aSitePage();

    page.visit.mockImplementation(() => new Promise(() => undefined));

    const { pool } = aSolver(page);
    const solver = createSolver({ pool, timeoutMs: 5000 });

    vi.useFakeTimers();

    const failing = expect(solver.fetch(A_GET, {}, "one")).rejects.toThrow("Timed out");

    await vi.advanceTimersByTimeAsync(5000);
    vi.useRealTimers();
    await failing;

    expect(page.close).toHaveBeenCalled();
  });

  it("goes through one check at a time, across every site and session", async () => {
    const page = aSitePage();
    let answerTheFirst: (answer: PageAnswer) => void = () => {};

    page.fetch.mockImplementationOnce(
      () =>
        new Promise<PageAnswer>((resolve) => {
          answerTheFirst = resolve;
        }),
    );

    const { solver } = aSolver(page);
    const first = solver.fetch(A_GET, {}, "one");
    const second = solver.fetch({ ...A_GET, url: "https://example.net/search?q=a" }, {}, "two");

    await vi.waitFor(() => {
      expect(page.fetch).toHaveBeenCalledTimes(1);
    });
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(page.fetch).toHaveBeenCalledTimes(1);

    answerTheFirst(anAnswer());
    await first;
    await second;

    expect(page.fetch).toHaveBeenCalledTimes(2);
  });

  it("starts a request’s time when its turn comes, not while it waits behind another", async () => {
    const page = aSitePage();
    const answerAfter = (ms: number) => () =>
      new Promise<PageAnswer>((resolve) => {
        setTimeout(() => {
          resolve(anAnswer());
        }, ms);
      });

    page.fetch.mockImplementationOnce(answerAfter(4000)).mockImplementationOnce(answerAfter(3000));

    const { pool } = aSolver(page);

    vi.useFakeTimers();

    const solver = createSolver({ pool, timeoutMs: 5000 });
    const first = solver.fetch(A_GET, {}, "one");
    const second = solver.fetch({ ...A_GET, url: "https://example.net/search?q=a" }, {}, "two");

    await vi.advanceTimersByTimeAsync(7500);
    vi.useRealTimers();

    await expect(first).resolves.toMatchObject({ status: 200 });
    await expect(second).resolves.toMatchObject({ status: 200 });
  });

  it("gives the next request its turn when one runs out of time", async () => {
    const page = aSitePage();

    page.visit.mockImplementationOnce(() => new Promise(() => undefined));

    const { pool } = aSolver(page);

    vi.useFakeTimers();

    const solver = createSolver({ pool, timeoutMs: 5000 });
    const stuck = expect(solver.fetch(A_GET, {}, "one")).rejects.toThrow("Timed out");
    const next = solver.fetch({ ...A_GET, url: "https://example.net/search?q=a" }, {}, "two");

    await vi.advanceTimersByTimeAsync(5000);
    vi.useRealTimers();

    await stuck;
    await expect(next).resolves.toMatchObject({ status: 200 });
  });

  it("asks straight away of a site the session is through, while another waits on its check", async () => {
    const page = aSitePage();
    const { pool } = aSolver(page);

    vi.useFakeTimers();

    const solver = createSolver({ pool, timeoutMs: 5000 });

    await solver.fetch(A_GET, {}, "one");
    page.visit.mockImplementationOnce(() => new Promise(() => undefined));

    const stuck = expect(
      solver.fetch({ ...A_GET, url: "https://example.net/search?q=a" }, {}, "two"),
    ).rejects.toThrow("Timed out");

    await vi.advanceTimersByTimeAsync(0);
    expect(page.visit).toHaveBeenCalledTimes(2);

    const through = solver.fetch(A_GET, {}, "one");

    await vi.advanceTimersByTimeAsync(0);
    await expect(through).resolves.toMatchObject({ status: 200 });

    await vi.advanceTimersByTimeAsync(5000);
    vi.useRealTimers();
    await stuck;
  });

  it("waits its turn and goes through the check where it shows again on a site it was through", async () => {
    const page = aSitePage({ answers: [anAnswer(), THE_CHECK, THE_CHECK] });
    const { solver } = aSolver(page);

    await solver.fetch(A_GET, {}, "one");

    await expect(solver.fetch(A_GET, {}, "one")).resolves.toMatchObject({ status: 200 });
    expect(page.visit).toHaveBeenCalledTimes(2);
    expect(page.fetch).toHaveBeenCalledTimes(4);
  });

  it("fails the requests already waiting for a site whose check just failed, untried", async () => {
    const page = aSitePage({ standings: ["blocked"] });
    const { solver } = aSolver(page);

    const first = expect(solver.fetch(A_GET, {}, "one")).rejects.toMatchObject({
      problemCode: "CloudflareRefusesAddress",
    });
    const waiting = expect(
      solver.fetch({ ...A_GET, url: "https://example.org/other" }, {}, "two"),
    ).rejects.toMatchObject({ problemCode: "CloudflareRefusesAddress" });
    const elsewhere = solver.fetch({ ...A_GET, url: "https://example.net/search?q=a" }, {}, "one");

    await first;
    await waiting;
    await expect(elsewhere).resolves.toMatchObject({ status: 200 });
    expect(page.visit).toHaveBeenCalledTimes(2);
  });

  it("rests the indexers of requests already waiting as it does the one whose check failed", async () => {
    const page = aSitePage();

    page.visit.mockImplementation(() => new Promise(() => undefined));

    const { pool } = aSolver(page);
    const solver = createSolver({ pool, timeoutMs: 5000 });
    const rested = { problemCode: "CloudflareCheckFailed", pause: { ms: 60_000, isExact: false } };

    vi.useFakeTimers();

    const first = expect(solver.fetch(A_GET, {}, "one")).rejects.toMatchObject(rested);
    const waiting = expect(solver.fetch(A_GET, {}, "two")).rejects.toMatchObject(rested);

    await vi.advanceTimersByTimeAsync(5000);
    vi.useRealTimers();
    await first;
    await waiting;

    expect(page.visit).toHaveBeenCalledTimes(1);
  });

  it("gives a request asked after a site’s check failed a fresh try", async () => {
    const { solver } = aSolver(aSitePage({ standings: ["blocked"] }));

    await expect(solver.fetch(A_GET, {}, "one")).rejects.toThrow();
    await expect(solver.fetch(A_GET, {}, "one")).resolves.toMatchObject({ status: 200 });
  });

  it("fails no waiting request where a site already through only answered slowly", async () => {
    const page = aSitePage();
    const { pool } = aSolver(page);

    vi.useFakeTimers();

    const solver = createSolver({ pool, timeoutMs: 5000 });

    await solver.fetch(A_GET, {}, "one");
    page.fetch.mockImplementationOnce(() => new Promise(() => undefined));

    const slow = expect(solver.fetch(A_GET, {}, "one")).rejects.toThrow("Timed out");

    await vi.advanceTimersByTimeAsync(1000);
    page.visit.mockImplementationOnce(() => new Promise(() => undefined));

    const stuck = expect(
      solver.fetch({ ...A_GET, url: "https://example.net/search?q=a" }, {}, "two"),
    ).rejects.toThrow("Timed out");
    const waiting = solver.fetch({ ...A_GET, url: "https://example.org/other" }, {}, "three");

    await vi.advanceTimersByTimeAsync(6000);
    vi.useRealTimers();
    await slow;
    await stuck;
    await expect(waiting).resolves.toMatchObject({ status: 200 });
  });
});
