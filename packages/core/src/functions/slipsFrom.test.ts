import { describe, expect, it } from "vitest";
import { searchFormsOf } from "@ValenceCore/functions/searchFormsOf";
import { slipsFrom } from "@ValenceCore/functions/slipsFrom";

describe("slipsFrom", () => {
  it.each([
    ["The Q-Miles", "q mils", 1],
    ["The Q-Miles", "qmils", 1],
    ["Superhuman", "superhumna", 1],
    ["The Long Road to Example Town", "exmaple raod", 2],
    ["Example Town", "exampletown", 0],
    ["Lantern Lantern", "lanternn lantern", 1],
    ["Amélie Example", "ameli exmple", 2],
  ])("takes %s for what was meant by %s", (name, search, slips) => {
    expect(slipsFrom(name, searchFormsOf(search))).toBe(slips);
  });

  it.each([
    ["Superhuman", "spr"],
    ["The Long Road", "long river"],
    ["Example Town", "something else"],
    ["Example Town", "?"],
    ["?", "example"],
    ["Lantern Town", "lanternn lantern"],
    ["Party Example", "warty"],
    ["Examination", "exan"],
  ])("does not take %s for what was meant by %s", (name, search) => {
    expect(slipsFrom(name, searchFormsOf(search))).toBeNull();
  });
});
