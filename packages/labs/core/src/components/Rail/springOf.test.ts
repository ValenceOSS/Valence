import { describe, expect, it } from "vitest";
import { springOf } from "@ValenceLabs/core/components/Rail/springOf";

describe("springOf", () => {
  it("writes a curve that starts at rest and ends at its place", () => {
    const { easing, duration } = springOf({ stiffness: 300, damping: 30, mass: 1 });
    expect(easing.startsWith("linear(0, ")).toBe(true);
    expect(easing.endsWith(", 1)")).toBe(true);
    expect(duration).toBeGreaterThan(100);
  });

  it("overshoots when it bounces", () => {
    const { easing } = springOf({ stiffness: 400, damping: 10, mass: 1 });
    const most = Math.max(...(easing.match(/[\d.]+/gu) ?? []).map(Number));
    expect(most).toBeGreaterThan(1);
  });

  it("stops after three seconds at most", () => {
    expect(springOf({ stiffness: 1, damping: 0, mass: 1 }).duration).toBeLessThanOrEqual(3010);
  });
});
