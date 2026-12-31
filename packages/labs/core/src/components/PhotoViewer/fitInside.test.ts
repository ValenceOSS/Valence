import { describe, expect, it } from "vitest";
import { fitInside } from "@ValenceLabs/core/components/PhotoViewer/fitInside";

describe("fitInside", () => {
  it("fills the narrower side of the space", () => {
    expect(fitInside({ width: 640, height: 427 }, { width: 1280, height: 600 })).toEqual({
      width: 899,
      height: 600,
    });
  });

  it("draws nothing in no space", () => {
    expect(fitInside({ width: 640, height: 427 }, { width: 0, height: 600 })).toEqual({
      width: 0,
      height: 0,
    });
  });
});
