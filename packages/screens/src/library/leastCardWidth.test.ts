import { describe, expect, it } from "vitest";
import { leastCardWidth } from "@ValenceScreens/library/leastCardWidth";

describe("leastCardWidth", () => {
  it("draws posters narrower than wide cards, and both wider as they are chosen larger", () => {
    expect(leastCardWidth("poster", "small")).toBe(130);
    expect(leastCardWidth("poster", "large")).toBe(220);
    expect(leastCardWidth("wide", "medium")).toBe(300);
  });
});
