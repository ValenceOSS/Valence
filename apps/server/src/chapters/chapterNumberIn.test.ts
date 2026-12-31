import { describe, expect, it } from "vitest";
import { chapterNumberIn } from "@ValenceServer/chapters/chapterNumberIn";

describe("chapterNumberIn", () => {
  it("reads the number after the word for a chapter, or the one a title starts with", () => {
    expect(chapterNumberIn("Part 2, Chapter Seven: The Storm")).toBe(7);
    expect(chapterNumberIn("12. The Storm")).toBe(12);
    expect(chapterNumberIn("XIV: The Storm")).toBe(14);
    expect(chapterNumberIn("Nine")).toBe(9);
    expect(chapterNumberIn("The Storm")).toBeNull();
    expect(chapterNumberIn("Ten Years Ago")).toBeNull();
    expect(chapterNumberIn("I Meet the Captain")).toBeNull();
  });
});
