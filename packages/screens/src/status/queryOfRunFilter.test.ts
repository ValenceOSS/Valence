import { describe, expect, it } from "vitest";
import { queryOfRunFilter } from "@ValenceScreens/status/queryOfRunFilter";

describe("queryOfRunFilter", () => {
  it("narrows nothing where no status is chosen", () => {
    expect(queryOfRunFilter(undefined)).toEqual({ status: null, hasIssues: null });
  });

  it("lists only the runs that finished without issues as done", () => {
    expect(queryOfRunFilter("completed")).toEqual({ status: "completed", hasIssues: false });
  });

  it("lists the runs that finished with issues apart", () => {
    expect(queryOfRunFilter("withIssues")).toEqual({ status: "completed", hasIssues: true });
  });

  it("asks for any other status as it is, whatever was recorded", () => {
    expect(queryOfRunFilter("failed")).toEqual({ status: "failed", hasIssues: null });
    expect(queryOfRunFilter("queued")).toEqual({ status: "queued", hasIssues: null });
  });
});
