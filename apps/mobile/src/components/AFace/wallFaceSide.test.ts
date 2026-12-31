import { FACE_SIDE } from "@ValenceMobile/components/AFace/FACE_SIDE";
import { wallFaceSide } from "@ValenceMobile/components/AFace/wallFaceSide";

describe("wallFaceSide", () => {
  it("draws a face on a phone at the usual size", () => {
    expect(wallFaceSide(1)).toBe(FACE_SIDE);
  });

  it("draws a face on a tablet well beyond the step everything else takes", () => {
    expect(wallFaceSide(1.2)).toBe(150);
    expect(wallFaceSide(1.2)).toBeGreaterThan(FACE_SIDE * 1.2);
  });
});
