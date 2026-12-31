import { describe, expect, it } from "vitest";
import { isUnnamedChapter } from "@ValenceServer/chapters/isUnnamedChapter";

describe("isUnnamedChapter", () => {
  it.each([
    "Chapter 7",
    "Chapter Twenty-One",
    "Track 03",
    "track03",
    "Part 12",
    "CD 1 - Track 4",
    "007",
    "XII",
    "Harbour Lights - 07",
    "Coastal Tales 2: Harbour Lights, Part 3 of 9",
    "",
    null,
  ])("sees that %s names nothing", (title) => {
    expect(isUnnamedChapter(title, ["Harbour Lights", "Coastal Tales"])).toBe(true);
  });

  it.each([
    "Chapter 7: The Storm",
    "Chapter 7 (The Storm)",
    "Prologue",
    "The Seven",
    "Part of the Sea",
  ])("keeps %s", (title) => {
    expect(isUnnamedChapter(title, ["Harbour Lights"])).toBe(false);
  });
});
