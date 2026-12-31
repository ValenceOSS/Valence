import { describe, expect, it } from "vitest";
import { webNameKey } from "@ValenceServer/music/web/webNameKey";

describe("webNameKey", () => {
  it("reads every kind of dash as a hyphen", () => {
    expect(webNameKey("alt‐J")).toBe(webNameKey("alt-J"));
    expect(webNameKey("Jay–Z")).toBe(webNameKey("Jay-Z"));
  });

  it("compares names as the library does otherwise", () => {
    expect(webNameKey("Beyoncé")).toBe(webNameKey("beyonce "));
  });
});
