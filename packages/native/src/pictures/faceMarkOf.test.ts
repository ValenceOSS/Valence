import { faceMarkOf } from "@ValenceNative/pictures/faceMarkOf";

describe("faceMarkOf", () => {
  it("never draws the chip too small to read on a small face", () => {
    const { mark, glyph } = faceMarkOf(24, "start");

    expect(mark.width).toBe(18);
    expect(glyph).toBe(10);
  });

  it("stops growing once it is large enough to read", () => {
    expect(faceMarkOf(200, "end").mark.width).toBe(40);
    expect(faceMarkOf(80, "end").mark.width).toBeLessThan(faceMarkOf(100, "end").mark.width);
  });
});
