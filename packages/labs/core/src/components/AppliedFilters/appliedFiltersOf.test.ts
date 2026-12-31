import { describe, expect, it } from "vitest";
import { appliedFiltersOf } from "@ValenceLabs/core/components/AppliedFilters/appliedFiltersOf";

const GROUPS = [
  {
    name: "Genre",
    options: [
      { id: "drama", label: "Drama" },
      { id: "comedy", label: "Comedy" },
    ],
  },
  { name: "Year", options: [{ id: "2024", label: "2024" }] },
];

describe("appliedFiltersOf", () => {
  it("names each filter that is on with its group, in the order of the menu", () => {
    expect(appliedFiltersOf(GROUPS, new Set(["2024", "comedy"]))).toEqual([
      { id: "comedy", said: "Genre: Comedy" },
      { id: "2024", said: "Year: 2024" },
    ]);
  });

  it("finds nothing where nothing is on", () => {
    expect(appliedFiltersOf(GROUPS, new Set())).toEqual([]);
  });
});
