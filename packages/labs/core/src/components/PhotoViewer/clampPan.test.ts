import { describe, expect, it } from "vitest";
import { clampPan } from "@ValenceLabs/core/components/PhotoViewer/clampPan";

describe("clampPan", () => {
  it("stops at the edges of the enlarged photo", () => {
    expect(
      clampPan(
        { scale: 2, x: 900, y: -900 },
        { width: 400, height: 300 },
        { width: 600, height: 400 },
      ),
    ).toEqual({ scale: 2, x: 100, y: -100 });
  });

  it("centres a side the photo does not fill", () => {
    expect(
      clampPan(
        { scale: 1, x: 40, y: 40 },
        { width: 400, height: 300 },
        { width: 600, height: 400 },
      ),
    ).toEqual({ scale: 1, x: 0, y: 0 });
  });
});
