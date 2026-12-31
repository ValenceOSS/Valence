import { describe, expect, it } from "vitest";
import { HOUSE_LIGHTS } from "@ValenceLabs/core/components/MoodBackground/HOUSE_LIGHTS";
import { orbsOf } from "@ValenceLabs/core/components/MoodBackground/orbsOf";

describe("orbsOf", () => {
  it("makes twenty-four orbs, placing the first lights where they ask", () => {
    const orbs = orbsOf([{ color: "#ff0000", at: "10% 20%", weight: 2 }, { color: "#0000ff" }]);
    expect(orbs).toHaveLength(24);
    expect(orbs[0]).toEqual([0.1, 0.2, 0.84, 1, 0, 0]);
    expect(orbs[1]?.slice(3)).toEqual([0, 0, 1]);
    expect(orbs[2]?.[0]).toBeCloseTo(0.417);
    expect(orbs[2]?.[1]).toBeCloseTo(0.125);
  });

  it("falls back to the house lights when given none, or only blanks", () => {
    expect(orbsOf([{ color: "" }])).toEqual(orbsOf(HOUSE_LIGHTS));
  });

  it("takes one light for each orb when given enough, leaving the rest dark", () => {
    const many = Array.from({ length: 24 }, () => ({ color: "not a colour" }));
    expect(orbsOf(many)[23]?.slice(3)).toEqual([0, 0, 0]);
  });
});
