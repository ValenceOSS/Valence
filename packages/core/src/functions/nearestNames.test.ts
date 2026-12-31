import { describe, expect, it } from "vitest";
import { nearestNames } from "@ValenceCore/functions/nearestNames";

describe("nearestNames", () => {
  it("gives only the names nearest to what was typed", () => {
    expect(
      nearestNames(["Exemplars", "The Examples", "Something", "Examples Two"], "exampels"),
    ).toEqual(["The Examples", "Examples Two"]);
  });

  it("gives none where nothing is near", () => {
    expect(nearestNames(["Something"], "exampels")).toEqual([]);
  });
});
