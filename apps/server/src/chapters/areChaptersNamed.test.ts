import { describe, expect, it } from "vitest";
import { areChaptersNamed } from "@ValenceServer/chapters/areChaptersNamed";

const of = (...titles: string[]) => titles.map((title) => ({ title }));

describe("areChaptersNamed", () => {
  it("asks for half of them to have a name", () => {
    expect(areChaptersNamed(of("Chapter 1", "The Storm"), [])).toBe(true);
    expect(areChaptersNamed(of("Prologue", "Chapter 1", "Chapter 2"), [])).toBe(false);
    expect(areChaptersNamed([], [])).toBe(false);
  });
});
