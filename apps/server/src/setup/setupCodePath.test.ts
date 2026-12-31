import { describe, expect, it } from "vitest";
import { setupCodePath } from "@ValenceServer/setup/setupCodePath";

describe("setupCodePath", () => {
  it("is beside the profile pictures, not among them", () => {
    expect(setupCodePath("/config/profiles")).toBe("/config/setup-code");
  });
});
