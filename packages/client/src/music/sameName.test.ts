import { describe, expect, it } from "vitest";
import { sameName } from "@ValenceClient/music/sameName";

describe("sameName", () => {
  it("matches a name however it was typed", () => {
    expect(sameName("alt‐J", "Alt-J")).toBe(true);
    expect(sameName("Beyoncé", "beyonce ")).toBe(true);
    expect(sameName("Guns N’ Roses", "Guns N' Roses")).toBe(true);
  });

  it("tells different names apart", () => {
    expect(sameName("Olivia Dean", "Olivia Rodrigo")).toBe(false);
  });
});
