import { describe, expect, it } from "vitest";
import { numberAt } from "@ValenceServer/chapters/numberAt";

describe("numberAt", () => {
  it.each([
    ["7", 7, 1],
    ["seven", 7, 1],
    ["twenty one", 21, 2],
    ["forty the", 40, 1],
    ["one hundred and twelve", 112, 4],
    ["a hundred five", 105, 3],
    ["two hundred", 200, 2],
    ["xiv", 14, 1],
    ["xc", 90, 1],
  ])("reads %s", (words, value, used) => {
    expect(numberAt(words.split(" "))).toEqual({ value, used });
  });

  it("finds none in ordinary words", () => {
    expect(numberAt(["the", "seven"])).toBeNull();
    expect(numberAt([])).toBeNull();
  });
});
