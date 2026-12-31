import { describe, expect, it } from "vitest";
import { secondsOf } from "@ValenceServer/playlists/import/secondsOf";

describe("secondsOf", () => {
  it("reads a length in seconds or milliseconds as whole seconds", () => {
    expect(secondsOf(268)).toBe(268);
    expect(secondsOf(262_960, 1000)).toBe(263);
  });

  it("gives nothing for a length missing or nonsense", () => {
    expect(secondsOf(undefined)).toBeUndefined();
    expect(secondsOf(null)).toBeUndefined();
    expect(secondsOf(0)).toBeUndefined();
    expect(secondsOf(-4)).toBeUndefined();
    expect(secondsOf(Number.NaN)).toBeUndefined();
    expect(secondsOf(90_000_000, 1000)).toBeUndefined();
  });
});
