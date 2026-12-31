import { describe, expect, it } from "vitest";
import { soundShareOf } from "@ValenceCore/functions/soundShareOf";

describe("soundShareOf", () => {
  it("is a quarter of the limit", () => {
    expect(soundShareOf(2001)).toBe(500);
  });

  it("leaves enough for stereo under the lowest limits", () => {
    expect(soundShareOf(250)).toBe(128);
  });

  it("is no limit where there is none", () => {
    expect(soundShareOf(null)).toBeNull();
  });
});
