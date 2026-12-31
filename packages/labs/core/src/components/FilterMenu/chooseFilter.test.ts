import { describe, expect, it } from "vitest";
import { chooseFilter } from "@ValenceLabs/core/components/FilterMenu/chooseFilter";

const GENRES = {
  name: "Genre",
  options: [
    { id: "drama", label: "Drama" },
    { id: "comedy", label: "Comedy" },
  ],
};

describe("chooseFilter", () => {
  it("ticks one alongside the rest", () => {
    expect([...chooseFilter(new Set(["drama"]), GENRES, "comedy", true)]).toEqual([
      "drama",
      "comedy",
    ]);
  });

  it("unticks one", () => {
    expect([...chooseFilter(new Set(["drama", "comedy"]), GENRES, "drama", false)]).toEqual([
      "comedy",
    ]);
  });

  it("keeps only one ticked in a group that takes one", () => {
    expect([
      ...chooseFilter(new Set(["drama", "x"]), { ...GENRES, isSingle: true }, "comedy", true),
    ]).toEqual(["x", "comedy"]);
  });
});
