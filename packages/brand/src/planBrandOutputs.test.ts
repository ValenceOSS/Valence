import { describe, expect, it } from "vitest";
import { planBrandOutputs } from "@ValenceBrand/planBrandOutputs";

describe("planBrandOutputs", () => {
  const outputs = planBrandOutputs();

  it("draws the logo for the phone and television in the logo’s own proportions", () => {
    for (const output of outputs) {
      if (output.kind === "mark") {
        expect(output.width / output.height).toBeCloseTo(140 / 132, 1);
      }
    }
  });
});
