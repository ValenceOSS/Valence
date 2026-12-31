import { describe, expect, it } from "vitest";
import { seedWeightOf } from "@ValenceServer/music/mixes/seedWeightOf";

describe("seedWeightOf", () => {
  it("counts an artist more the more they are played, up to a limit", () => {
    expect(seedWeightOf(0, 30)).toBe(1);
    expect(seedWeightOf(99, 30)).toBeCloseTo(1.8);
    expect(seedWeightOf(1_000_000, 30)).toBeCloseTo(2.4);
  });

  it("counts the most listened to a little more", () => {
    expect(seedWeightOf(0, 0)).toBe(1.5);
    expect(seedWeightOf(0, 5)).toBeCloseTo(1.4);
  });
});
