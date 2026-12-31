import { describe, expect, it } from "vitest";
import { packedOrbs } from "@ValenceLabs/core/components/MoodBackground/packedOrbs";

describe("packedOrbs", () => {
  it("packs each orb into place, strength and one number for its colour", () => {
    expect([...packedOrbs([[0.5, 0.25, 0.375, 1, 0, 1 / 255], []])]).toEqual([
      0.5, 0.25, 0.375, 16711681, 0, 0, 0, 0,
    ]);
  });
});
