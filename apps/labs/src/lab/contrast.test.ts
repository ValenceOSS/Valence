import { describe, expect, it } from "vitest";
import { contrast } from "@ValenceLabsSite/lab/contrast";

describe("contrast", () => {
  it("is 21 for black on white, either way round", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21);
    expect(contrast("#ffffff", "#000000")).toBeCloseTo(21);
  });

  it("is 1 for a colour on itself", () => {
    expect(contrast("#336699", "#336699")).toBe(1);
  });
});
