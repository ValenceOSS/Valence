import { describe, expect, it } from "vitest";
import { lightAt, lightFlag } from "@ValenceServer/music/editors/lightFlag";

describe("lightAt", () => {
  it("stays between dark and full light, and is the same for the same seed", () => {
    for (const [x, y] of [
      [0, 0],
      [0.3, 0.2],
      [1, 1],
    ] as const) {
      const light = lightAt(x, y, 3);

      expect(light).toBeGreaterThanOrEqual(0);
      expect(light).toBeLessThanOrEqual(1);
      expect(lightAt(x, y, 3)).toBe(light);
    }
  });
});

describe("lightFlag", () => {
  it("draws the flag as a grid of single-coloured tiles and keeps its size", () => {
    const edge = 20;
    const flag = new Uint8Array(edge * edge * 3).fill(200);
    const lit = lightFlag(flag, edge, 1);

    expect(lit).toHaveLength(flag.length);
    expect(lit[0]).toBe(lit[3]);
    expect(lit[0]).toBe(lit[edge * 3]);
    expect(Math.min(...lit)).toBeLessThan(200);
  });
});
