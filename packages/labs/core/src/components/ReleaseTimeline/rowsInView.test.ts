import { describe, expect, it } from "vitest";
import { TIMELINE_SIZES } from "@ValenceLabs/core/components/ReleaseTimeline/TIMELINE_SIZES";
import { rowsInView } from "@ValenceLabs/core/components/ReleaseTimeline/rowsInView";

describe("rowsInView", () => {
  it("draws the rows in view and a few beyond, never past the last", () => {
    expect(rowsInView(0, TIMELINE_SIZES.row * 10, 100)).toEqual({
      first: 0,
      last: 10 + TIMELINE_SIZES.rowsBeyond,
    });
    expect(rowsInView(0, TIMELINE_SIZES.row * 10, 4)).toEqual({ first: 0, last: 4 });
  });

  it("starts a few rows above the view once scrolled down", () => {
    expect(rowsInView(TIMELINE_SIZES.row * 50, TIMELINE_SIZES.row * 10, 100).first).toBe(
      50 - TIMELINE_SIZES.rowsBeyond,
    );
  });
});
