import { describe, expect, it } from "vitest";
import { foldCrumbs } from "@ValenceLabs/core/components/Breadcrumbs/foldCrumbs";

describe("foldCrumbs", () => {
  it("keeps a short trail whole", () => {
    expect(foldCrumbs(["a", "b", "c"], 4)).toEqual({ lead: [], folded: [], tail: ["a", "b", "c"] });
  });

  it("keeps the first and last crumbs and folds the middle", () => {
    expect(foldCrumbs(["a", "b", "c", "d", "e", "f"], 4)).toEqual({
      lead: ["a"],
      folded: ["b", "c", "d"],
      tail: ["e", "f"],
    });
  });

  it("never folds when it may show fewer than three", () => {
    expect(foldCrumbs(["a", "b", "c", "d"], 2).tail).toEqual(["a", "b", "c", "d"]);
  });
});
