import { describe, expect, it } from "vitest";
import { alongTheGuide } from "@ValenceLabs/core/components/ProgrammeGuide/alongTheGuide";
import { GUIDE_SIZES } from "@ValenceLabs/core/components/ProgrammeGuide/GUIDE_SIZES";

const HOUR_MS = 60 * 60 * 1000;

describe("alongTheGuide", () => {
  it("places a moment by the hours since the start", () => {
    expect(alongTheGuide(HOUR_MS * 1.5, 0, HOUR_MS * 4)).toBe(GUIDE_SIZES.hour * 1.5);
  });

  it("keeps a moment before the start, or past the end, at the edge", () => {
    expect(alongTheGuide(-HOUR_MS, 0, HOUR_MS * 4)).toBe(0);
    expect(alongTheGuide(HOUR_MS * 9, 0, HOUR_MS * 4)).toBe(GUIDE_SIZES.hour * 4);
  });
});
