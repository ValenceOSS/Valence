import { describe, expect, it } from "vitest";
import { tileScale } from "@ValenceUI/tileScale";

describe("tileScale", () => {
  it("draws every face at its own size where nothing is lit", () => {
    expect([0, 1, 2].map((position) => tileScale(position, null))).toEqual([1, 1, 1]);
  });

  it("grows only the lit face, leaving its neighbours alone", () => {
    expect([0, 1, 2].map((position) => tileScale(position, 1))).toEqual([1, 1.15, 1]);
  });
});
