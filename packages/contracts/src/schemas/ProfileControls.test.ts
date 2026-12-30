import { describe, expect, it } from "vitest";
import { ProfileControlsChangeSchema } from "./ProfileControls";

describe("ProfileControlsChangeSchema", () => {
  it("refuses a change to nothing", () => {
    expect(ProfileControlsChangeSchema.safeParse({}).success).toBe(false);
  });
});
