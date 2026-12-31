import { describe, expect, it } from "vitest";
import { typoDistance } from "@ValenceCore/functions/typoDistance";

describe("typoDistance", () => {
  it("counts nothing between a word and itself", () => {
    expect(typoDistance("mistborn", "mistborn", 2)).toBe(0);
  });

  it("counts a letter changed, added or dropped as one slip", () => {
    expect(typoDistance("mistbirn", "mistborn", 2)).toBe(1);
    expect(typoDistance("mistborne", "mistborn", 2)).toBe(1);
    expect(typoDistance("mistbrn", "mistborn", 2)).toBe(1);
  });

  it("counts two neighbours swapped as one slip", () => {
    expect(typoDistance("sandresn", "sandersn", 2)).toBe(1);
    expect(typoDistance("hial", "hail", 2)).toBe(1);
  });

  it("gives up past the most worth counting", () => {
    expect(typoDistance("dune", "foundation", 2)).toBe(3);
    expect(typoDistance("abcd", "wxyz", 1)).toBe(2);
  });
});
