import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import { describe, expect, it } from "vitest";
import { NO_WORK, SOLVER_NOT_USED } from "@ValenceContracts/schemas/Requests";
import { describeRequestsSolver } from "@ValenceScreens/components/AdminArea/components/RequestsPanel/describeRequestsSolver";
import type { RequestsOverview, RequestsSolver } from "@ValenceContracts/schemas/Requests";

/**
 * What the server heard from a service whose solver is as given.
 */
const hearing = (solver: RequestsSolver | null): RequestsOverview => ({
  address: "http://requests:8421",
  isReachable: solver !== null,
  problem: null,
  problemCode: null,
  checkedAt: "2026-09-28T12:00:00.000Z",
  status:
    solver === null
      ? null
      : {
          version: "0.4.0",
          vpn: {
            isConfigured: false,
            isUp: null,
            publicAddress: null,
            country: null,
            checkedAt: null,
            problem: null,
            problemCode: null,
          },
          indexers: { total: 0, enabled: 0, failing: [] },
          solver,
        },
  work: NO_WORK,
});

describe("describeRequestsSolver", () => {
  it("says nothing until the service answers", () => {
    expect(describeRequestsSolver(hearing(null)).label).toBe("Not checked");
  });

  it("says nothing of a service too old to report on its solver, rather than calling it working", () => {
    const answered = hearing(SOLVER_NOT_USED);
    const status = answered.status === null ? null : { ...answered.status, solver: null };

    expect(describeRequestsSolver({ ...answered, status })).toMatchObject({
      label: "Not checked",
      tone: "quiet",
    });
  });

  it("calls a solver nothing has asked for yet working rather than broken", () => {
    expect(describeRequestsSolver(hearing(SOLVER_NOT_USED))).toMatchObject({
      label: "Online",
      tone: "success",
    });
  });

  it("says why the browser will not start", () => {
    expect(
      describeRequestsSolver(
        hearing({ ...SOLVER_NOT_USED, startProblem: verbatimMessage("No browser installed") }),
      ),
    ).toMatchObject({
      label: "Can’t start",
      tone: "error",
      detail: "Couldn’t start: No browser installed",
    });
  });

  it("stays online when one site fails while others get through, and names that site", () => {
    const described = describeRequestsSolver(
      hearing({
        ...SOLVER_NOT_USED,
        passed: 3,
        failed: 1,
        lastPassedAt: "2026-09-28T11:00:00.000Z",
        lastFailedAt: "2026-09-28T11:30:00.000Z",
        lastFailedSite: "site.example",
        problem: verbatimMessage("Timed out"),
      }),
    );

    expect(described).toMatchObject({ label: "Online", tone: "success" });
    expect(described.detail).toMatch(/site\.example last failed .+: Timed out\.$/u);
    expect(described.help).not.toBeUndefined();
  });

  it("still names a failing site after another has got through", () => {
    const described = describeRequestsSolver(
      hearing({
        ...SOLVER_NOT_USED,
        passed: 1,
        failed: 1,
        lastPassedAt: "2026-09-28T11:40:00.000Z",
        lastFailedAt: "2026-09-28T11:30:00.000Z",
        lastFailedSite: "site.example",
        problem: verbatimMessage("Timed out"),
      }),
    );

    expect(described.label).toBe("Online");
    expect(described.detail).toContain("site.example");
  });

  it.each([
    ["nothing ever has", null],
    ["nothing has for over an hour", "2026-09-28T10:29:59.000Z"],
  ])("warns that no site is getting through when %s", (_, lastPassedAt) => {
    const described = describeRequestsSolver(
      hearing({
        ...SOLVER_NOT_USED,
        failed: 1,
        lastPassedAt,
        lastFailedAt: "2026-09-28T11:30:00.000Z",
        lastFailedSite: "site.example",
        problem: verbatimMessage("Timed out"),
      }),
    );

    expect(described).toMatchObject({ label: "No sites getting through", tone: "warning" });
    expect(described.detail).toContain("site.example");
  });

  it("says when it last failed without a site for a service too old to name one", () => {
    const { lastFailedSite: _, ...older } = SOLVER_NOT_USED;

    expect(
      describeRequestsSolver(
        hearing({
          ...older,
          failed: 1,
          lastFailedAt: "2026-09-28T11:30:00.000Z",
          problem: verbatimMessage("Timed out"),
        }),
      ).detail,
    ).toMatch(/Last failed .+: Timed out\.$/u);
  });

  it("is online once a site gets through, however long after a failure an older service still holds", () => {
    const { lastFailedSite: _, ...older } = SOLVER_NOT_USED;

    expect(
      describeRequestsSolver(
        hearing({
          ...older,
          passed: 1,
          failed: 1,
          lastFailedAt: "2026-09-28T08:00:00.000Z",
          lastPassedAt: "2026-09-28T11:30:00.000Z",
          problem: verbatimMessage("Timed out"),
        }),
      ),
    ).toMatchObject({ label: "Online", tone: "success" });
  });

  it("calls an open browser working", () => {
    expect(
      describeRequestsSolver(
        hearing({
          ...SOLVER_NOT_USED,
          isRunning: true,
          sites: 1,
          runningSince: "2026-09-28T11:00:00.000Z",
          passed: 2,
          lastPassedAt: "2026-09-28T11:30:00.000Z",
        }),
      ),
    ).toEqual({ label: "Online", tone: "success", detail: "" });
  });

  it("calls a closed browser whose last request got through working, not down", () => {
    expect(
      describeRequestsSolver(
        hearing({ ...SOLVER_NOT_USED, passed: 1, lastPassedAt: "2026-09-28T11:30:00.000Z" }),
      ),
    ).toMatchObject({ label: "Online", tone: "success" });
  });
});
