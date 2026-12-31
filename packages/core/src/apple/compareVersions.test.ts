import { describe, expect, it } from "vitest";
import { compareVersions } from "@ValenceCore/apple/compareVersions";

describe("compareVersions", () => {
  it("reads each part as a number rather than as text", () => {
    expect(compareVersions("1.10.0", "1.9.0")).toBeGreaterThan(0);
    expect(compareVersions("1.9.0", "1.10.0")).toBeLessThan(0);
  });

  it("counts a missing part as nought", () => {
    expect(compareVersions("1.11", "1.11.0")).toBe(0);
    expect(compareVersions("2", "1.99.99")).toBeGreaterThan(0);
  });
});
