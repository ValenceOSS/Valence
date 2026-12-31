import { describe, expect, it } from "vitest";
import { withOverride } from "@ValenceServer/segments/withOverride";
import type { HeldSegment } from "@ValenceServer/segments/HeldSegment";

const FOUND: HeldSegment = { kind: "intro", startSeconds: 30, endSeconds: 120, source: "chapter" };

const SET: HeldSegment = { kind: "intro", startSeconds: 25, endSeconds: 115, source: "manual" };

describe("withOverride", () => {
  it("sets a stretch by hand over what was found, replacing one set before", () => {
    expect(withOverride([FOUND, SET], "intro", { startSeconds: 20, endSeconds: 110 })).toEqual([
      FOUND,
      { kind: "intro", startSeconds: 20, endSeconds: 110, source: "manual" },
    ]);
  });

  it("turns a kind off, keeping what was found for later", () => {
    expect(withOverride([FOUND], "intro", "turnedOff")).toEqual([
      FOUND,
      { kind: "intro", startSeconds: 0, endSeconds: 0, source: "manual" },
    ]);
  });

  it("clears only what was set by hand for that kind, so what was found comes back", () => {
    const credits: HeldSegment = { ...SET, kind: "credits" };

    expect(withOverride([FOUND, SET, credits], "intro", "cleared")).toEqual([FOUND, credits]);
  });
});
