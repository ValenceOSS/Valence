import { describe, expect, it } from "vitest";
import { holdsWords } from "@ValenceCore/functions/holdsWords";

describe("holdsWords", () => {
  it("finds a word, and not the same letters inside another", () => {
    expect(holdsWords("Off the wall.", "wall", "whole")).toBe(true);
    expect(holdsWords("William Wallace", "wall", "whole")).toBe(false);
    expect(holdsWords("A swallow", "wall", "started")).toBe(false);
  });

  it("lets the last word go on where it may still be being typed", () => {
    expect(holdsWords("William Wallace", "william wall", "started")).toBe(true);
  });

  it("counts neither accents nor punctuation", () => {
    expect(holdsWords("Zoë O’Neil-Hart", "oneil hart", "whole")).toBe(true);
  });

  it("looks anywhere in a script without spaces", () => {
    expect(holdsWords("進撃の巨人", "巨人", "whole")).toBe(true);
  });

  it("holds nothing where only punctuation was typed", () => {
    expect(holdsWords("What?", "?", "whole")).toBe(false);
  });
});
