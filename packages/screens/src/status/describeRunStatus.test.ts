import { describe, expect, it } from "vitest";
import { describeRunStatus } from "@ValenceScreens/status/describeRunStatus";

describe("describeRunStatus", () => {
  it("says done for a run that finished without issues", () => {
    expect(describeRunStatus({ status: "completed", issueCount: 0 })).toEqual({
      label: "Done",
      tone: "success",
    });
  });

  it("counts the issues of a run that finished with some, in the colour that needs a look", () => {
    expect(describeRunStatus({ status: "completed", issueCount: 1 })).toEqual({
      label: "Done · 1 issue",
      tone: "warning",
    });
    expect(describeRunStatus({ status: "completed", issueCount: 3 })).toEqual({
      label: "Done · 3 issues",
      tone: "warning",
    });
  });

  it("says done for a run from a server that does not count issues", () => {
    expect(describeRunStatus({ status: "completed" })).toEqual({ label: "Done", tone: "success" });
  });

  it("leaves a failed run failed whatever it recorded", () => {
    expect(describeRunStatus({ status: "failed", issueCount: 4 })).toEqual({
      label: "Failed",
      tone: "danger",
    });
  });
});
