import { describe, expect, it } from "vitest";
import { rubberBand } from "@ValenceLabs/core/components/Resizable/rubberBand";

describe("rubberBand", () => {
  it("leaves a width inside its limits alone", () => {
    expect(rubberBand(300, 200, 400)).toBe(300);
  });

  it("gives less the further it is pulled past a limit", () => {
    const little = rubberBand(450, 200, 400) - 400;
    const lot = rubberBand(800, 200, 400) - 400;
    expect(little).toBeGreaterThan(0);
    expect(little).toBeLessThan(50);
    expect(lot).toBeLessThan(120);
  });

  it("stretches below its floor too", () => {
    expect(rubberBand(100, 200, 400)).toBeLessThan(200);
    expect(rubberBand(100, 200, 400)).toBeGreaterThan(100);
  });
});
