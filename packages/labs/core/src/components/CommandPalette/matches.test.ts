import { describe, expect, it } from "vitest";
import { matches } from "@ValenceLabs/core/components/CommandPalette/matches";

const item = { id: "scan", label: "Scan library", detail: "Films and shows" };

describe("matches", () => {
  it("finds every typed word in the name or detail, in any order", () => {
    expect(matches(item, "SHOWS scan")).toBe(true);
  });

  it("misses when a word is not there", () => {
    expect(matches(item, "scan music")).toBe(false);
  });

  it("matches everything when nothing is typed", () => {
    expect(matches(item, "  ")).toBe(true);
  });
});
