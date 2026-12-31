import { describe, expect, it } from "vitest";
import { LiveGuideOffsetChangeSchema } from "@ValenceContracts/schemas/LiveGuideOffset";

describe("LiveGuideOffset", () => {
  it("refuses a correction of more than a day", () => {
    expect(LiveGuideOffsetChangeSchema.safeParse({ scope: "channel", minutes: 1500 }).success).toBe(
      false,
    );
  });
});
