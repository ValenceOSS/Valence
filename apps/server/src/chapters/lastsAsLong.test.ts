import { describe, expect, it } from "vitest";
import { lastsAsLong } from "@ValenceServer/chapters/lastsAsLong";

describe("lastsAsLong", () => {
  it("allows three hundredths either way", () => {
    expect(lastsAsLong(1000, 1030)).toBe(true);
    expect(lastsAsLong(1000, 1031)).toBe(false);
  });

  it("never agrees where a length is not known", () => {
    expect(lastsAsLong(null, 1000)).toBe(false);
    expect(lastsAsLong(1000, null)).toBe(false);
    expect(lastsAsLong(0, 0)).toBe(false);
  });
});
