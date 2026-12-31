import { describe, expect, it } from "vitest";
import { holdsSearch } from "@ValenceCore/functions/holdsSearch";

describe("holdsSearch", () => {
  it("finds a name whatever its case, accents and punctuation", () => {
    expect(holdsSearch("Mr. Example", "mr example")).toBe(true);
    expect(holdsSearch("Mr Example", "MR. EXAMPLE")).toBe(true);
    expect(holdsSearch("Amélie", "amelie")).toBe(true);
    expect(holdsSearch("Spider-Man", "spiderman")).toBe(true);
    expect(holdsSearch("Spider-Man: Homecoming", "derman:home")).toBe(true);
  });

  it("does not find a name that does not hold what was typed", () => {
    expect(holdsSearch("The Art", "heart")).toBe(false);
  });

  it("holds everything where nothing was typed", () => {
    expect(holdsSearch("Arrival", "  ")).toBe(true);
  });

  it("looks for punctuation typed alone", () => {
    expect(holdsSearch("Who?", "?")).toBe(true);
    expect(holdsSearch("Arrival", "?")).toBe(false);
    expect(holdsSearch("Candy", "&")).toBe(false);
    expect(holdsSearch("R&B", "&")).toBe(true);
  });
});
