import { describe, expect, it } from "vitest";
import { zoomTowards } from "@ValenceLabs/core/components/PhotoViewer/zoomTowards";

describe("zoomTowards", () => {
  it("keeps the point under the pointer still", () => {
    expect(zoomTowards({ scale: 1, x: 0, y: 0 }, 2, { x: 100, y: -50 })).toEqual({
      scale: 2,
      x: -100,
      y: 50,
    });
  });

  it("zooms about the centre when pointed there", () => {
    expect(zoomTowards({ scale: 2, x: 30, y: 10 }, 1, { x: 0, y: 0 })).toEqual({
      scale: 1,
      x: 15,
      y: 5,
    });
  });
});
