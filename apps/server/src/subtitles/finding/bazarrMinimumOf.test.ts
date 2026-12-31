import { describe, expect, it } from "vitest";
import { bazarrMinimumOf } from "@ValenceServer/subtitles/finding/bazarrMinimumOf";

describe("bazarrMinimumOf", () => {
  it("gives a score below a close match Bazarr’s default for its kind", () => {
    expect(bazarrMinimumOf(30, "film")).toBe(70);
    expect(bazarrMinimumOf(30, "episode")).toBe(90);
  });
});
