import { describe, expect, it } from "vitest";
import { appearancesOf } from "@ValenceServer/onScreen/appearancesOf";

const seen = (personId: string, seconds: number, likeness: number) => ({
  personId,
  seconds,
  likeness,
});

describe("appearancesOf", () => {
  it("makes one appearance of a scene the camera cuts away in, and another of a later scene", () => {
    expect(appearancesOf([seen("7", 100, 0.6), seen("7", 140, 0.5), seen("7", 900, 0.7)])).toEqual([
      {
        personId: 7,
        appearances: [
          { startSeconds: 92, endSeconds: 148 },
          { startSeconds: 892, endSeconds: 908 },
        ],
      },
    ]);
  });

  it("counts a likely face only beside a certain one", () => {
    expect(appearancesOf([seen("7", 100, 0.6), seen("7", 120, 0.4), seen("7", 500, 0.4)])).toEqual([
      { personId: 7, appearances: [{ startSeconds: 92, endSeconds: 128 }] },
    ]);
  });

  it("leaves out somebody never seen for certain", () => {
    expect(appearancesOf([seen("7", 100, 0.44), seen("7", 104, 0.43)])).toEqual([]);
  });

  it("never starts before the film does", () => {
    expect(appearancesOf([seen("7", 2, 0.6)])[0]?.appearances[0]?.startSeconds).toBe(0);
  });
});
