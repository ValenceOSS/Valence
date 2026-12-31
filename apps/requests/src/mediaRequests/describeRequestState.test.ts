import { toMessage } from "@ValenceI18n/toMessage";
import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import { describe, expect, it } from "vitest";
import { describeRequestState } from "@ValenceRequests/mediaRequests/describeRequestState";
import type { RequestItemState } from "@ValenceContracts/schemas/MediaRequest";

const APPROVED = { approval: "approved" as const, problem: null, problemCode: null };

/**
 * Items in the states given.
 */
const items = (...states: RequestItemState[]) =>
  states.map((state) => ({
    state,
    problem: state === "failed" ? verbatimMessage("It went wrong") : null,
    problemCode: null,
  }));

describe("describeRequestState", () => {
  it("waits on approval, or says it was refused, before anything else", () => {
    expect(
      describeRequestState(
        { approval: "awaiting", problem: null, problemCode: null },
        items("wanted"),
      ),
    ).toEqual({
      state: "awaitingApproval",
      problem: null,
      problemCode: null,
    });
    expect(
      describeRequestState({ approval: "refused", problem: null, problemCode: null }, []),
    ).toEqual({
      state: "refused",
      problem: null,
      problemCode: null,
    });
  });

  it("shows what is furthest along of what is under way", () => {
    expect(
      describeRequestState(APPROVED, items("available", "searching", "downloading", "wanted"))
        .state,
    ).toBe("downloading");
  });

  it("says why it failed, before anything wanted", () => {
    expect(describeRequestState(APPROVED, items("wanted", "failed"))).toEqual({
      state: "failed",
      problem: "It went wrong",
      problemCode: null,
    });
  });

  it("counts a series as available while its next episodes have not aired", () => {
    expect(describeRequestState(APPROVED, items("available", "waiting")).state).toBe("available");
    expect(describeRequestState(APPROVED, items("available", "wanted")).state).toBe("wanted");
    expect(describeRequestState(APPROVED, items("waiting")).state).toBe("waiting");
    expect(describeRequestState(APPROVED, []).state).toBe("waiting");
  });

  it("says what went wrong with the request itself first", () => {
    expect(
      describeRequestState(
        { approval: "approved", problem: verbatimMessage("No library"), problemCode: null },
        items("wanted"),
      ),
    ).toEqual({ state: "wanted", problem: "No library", problemCode: null });
  });

  it("says what kind of problem it is, beside what went wrong", () => {
    expect(
      describeRequestState(APPROVED, [
        {
          state: "filing",
          problem: verbatimMessage("May not write"),
          problemCode: "MayNotWriteToLibrary",
        },
      ]),
    ).toEqual({ state: "filing", problem: "May not write", problemCode: "MayNotWriteToLibrary" });
    expect(
      describeRequestState(
        {
          approval: "approved",
          problem: verbatimMessage("Refused"),
          problemCode: "CloudflareRefusesAddress",
        },
        items("wanted"),
      ).problemCode,
    ).toBe("CloudflareRefusesAddress");
  });

  it("counts a film here once its first version is, whatever its further versions are doing", () => {
    expect(
      describeRequestState(APPROVED, [
        { state: "available", problem: null, problemCode: null, versionProfileId: null },
        {
          state: "downloading",
          problem: null,
          problemCode: null,
          versionProfileId: "3fa85f64-5717-4562-b3fc-2c963f66afa6",
        },
      ]).state,
    ).toBe("available");
  });

  it("says what went wrong fetching one episode before what has only left the library", () => {
    const gone = {
      state: "failed" as const,
      problem: toMessage("common.noLongerInTheLibrary"),
      problemCode: null,
    };
    const broken = {
      state: "failed" as const,
      problem: verbatimMessage("No seeders"),
      problemCode: null,
    };

    expect(describeRequestState(APPROVED, [gone, broken]).problem).toEqual(broken.problem);
    expect(describeRequestState(APPROVED, [gone, gone])).toMatchObject({
      state: "failed",
      problem: gone.problem,
    });
    expect(describeRequestState(APPROVED, [gone, { ...broken, problem: null }]).problem).toBeNull();
  });
});
