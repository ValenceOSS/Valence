import { describe, expect, it } from "vitest";
import { holdsEveryWord } from "@ValenceCore/functions/holdsEveryWord";

describe("holdsEveryWord", () => {
  it("finds the words in any order, with others between", () => {
    expect(holdsEveryWord("The Long Road to Example Town", "example road")).toBe(true);
    expect(holdsEveryWord("The Long Road to Example Town", "long exam")).toBe(true);
  });

  it("needs every one of them, whole but for the last", () => {
    expect(holdsEveryWord("The Long Road", "long river")).toBe(false);
    expect(holdsEveryWord("The Long Road", "lon road")).toBe(false);
  });

  it("is not for a single word", () => {
    expect(holdsEveryWord("The Long Road", "road")).toBe(false);
  });
});
