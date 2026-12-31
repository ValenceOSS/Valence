import { describe, expect, it } from "vitest";
import { effectiveSegmentsOf } from "@ValenceServer/segments/effectiveSegmentsOf";
import type { HeldSegment } from "@ValenceServer/segments/HeldSegment";

const held = (
  kind: HeldSegment["kind"],
  source: HeldSegment["source"],
  startSeconds: number,
  endSeconds: number,
): HeldSegment => ({ kind, source, startSeconds, endSeconds });

describe("effectiveSegmentsOf", () => {
  it("skips what was set by hand over what was imported, read from the chapters or heard", () => {
    expect(
      effectiveSegmentsOf([
        held("intro", "fingerprint", 30, 120),
        held("intro", "chapter", 28, 118),
        held("intro", "manual", 25, 115),
        held("intro", "imported", 29, 119),
      ]),
    ).toEqual([{ kind: "intro", startSeconds: 25, endSeconds: 115, source: "manual" }]);
  });

  it("skips what the chapters say over what was heard, calling it detected", () => {
    expect(
      effectiveSegmentsOf([
        held("credits", "fingerprint", 1300, 1440),
        held("intro", "fingerprint", 30, 120),
        held("intro", "chapter", 28, 118),
      ]),
    ).toEqual([
      { kind: "intro", startSeconds: 28, endSeconds: 118, source: "fingerprint" },
      { kind: "credits", startSeconds: 1300, endSeconds: 1440, source: "fingerprint" },
    ]);
  });

  it("skips nothing of a kind turned off by hand", () => {
    expect(
      effectiveSegmentsOf([held("intro", "fingerprint", 30, 120), held("intro", "manual", 0, 0)]),
    ).toEqual([]);
  });
});
