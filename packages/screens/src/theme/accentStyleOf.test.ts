import { describe, expect, it } from "vitest";
import { accentStyleOf } from "@ValenceScreens/theme/accentStyleOf";

describe("accentStyleOf", () => {
  it("sets the accent, a darker one to point at, and light text on a dark colour", () => {
    expect(accentStyleOf("#3a8ee8")).toBe(
      "--color-accent:#3a8ee8;--color-accent-hover:color-mix(in oklab, #3a8ee8 85%, black);--color-accent-contrast:#ffffff",
    );
  });

  it("sets dark text on a light colour", () => {
    expect(accentStyleOf("#f2c94c")).toContain("--color-accent-contrast:#0e0e0e");
  });
});
