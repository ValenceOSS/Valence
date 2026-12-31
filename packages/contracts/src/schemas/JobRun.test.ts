import { describe, expect, it } from "vitest";
import { JobRunQuerySchema } from "@ValenceContracts/schemas/JobRun";

describe("JobRunQuerySchema ordering and paging", () => {
  it("starts at the newest and the first page, with no end to the time asked for", () => {
    expect(JobRunQuerySchema.parse({})).toMatchObject({ sort: "newest", offset: 0, untilMs: null });
  });
});
