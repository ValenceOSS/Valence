import { describe, expect, it } from "vitest";
import { describeNewerSchema } from "@ValenceServer/db/describeNewerSchema";

describe("describeNewerSchema", () => {
  it("counts in words that read the same for one as for several", () => {
    expect(describeNewerSchema(1)).toContain("1 migration this");
    expect(describeNewerSchema(3)).toContain("3 migrations this");
  });
});
