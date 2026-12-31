import { describe, expect, it } from "vitest";
import { markersOf } from "@ValenceServer/segments/markersOf";

describe("markersOf", () => {
  it("describes every kind, with what was found beneath what was set by hand", () => {
    expect(
      markersOf([
        { kind: "intro", startSeconds: 30, endSeconds: 120, source: "fingerprint" },
        { kind: "intro", startSeconds: 28, endSeconds: 118, source: "chapter" },
        { kind: "intro", startSeconds: 25, endSeconds: 115, source: "manual" },
        { kind: "credits", startSeconds: 0, endSeconds: 0, source: "manual" },
        { kind: "credits", startSeconds: 1300, endSeconds: 1440, source: "imported" },
      ]),
    ).toEqual([
      {
        kind: "intro",
        detected: { startSeconds: 28, endSeconds: 118, origin: "chapter" },
        manual: { startSeconds: 25, endSeconds: 115 },
        isTurnedOff: false,
      },
      { kind: "recap", detected: null, manual: null, isTurnedOff: false },
      {
        kind: "credits",
        detected: { startSeconds: 1300, endSeconds: 1440, origin: "imported" },
        manual: null,
        isTurnedOff: true,
      },
      { kind: "preview", detected: null, manual: null, isTurnedOff: false },
    ]);
  });
});
