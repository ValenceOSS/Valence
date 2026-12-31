import { describe, expect, it } from "vitest";
import { likelyDuplicatesOf } from "@ValenceClient/music/likelyDuplicatesOf";

const named = (names: string[]) => likelyDuplicatesOf("Ossian Grey", names, (name) => name);

describe("likelyDuplicatesOf", () => {
  it("suggests another way of writing the name, most alike first", () => {
    expect(
      named(["Arctic Monkeys", "Ossian Grey Band", "Osian Grey", "OSSIAN GREY", "Grey Matter"]),
    ).toEqual(["OSSIAN GREY", "Osian Grey", "Ossian Grey Band", "Grey Matter"]);
  });

  it("suggests nothing for names with nothing in common", () => {
    expect(named(["Arctic Monkeys", "alt-J", "The Beatles"])).toEqual([]);
  });

  it("never suggests an artist for sharing only a common word", () => {
    expect(likelyDuplicatesOf("The Grey", ["The Beatles"], (name) => name)).toEqual([]);
  });

  it("suggests at most a dozen", () => {
    expect(
      named(Array.from({ length: 20 }, (_, at) => `Ossian Grey ${at.toString()}`)),
    ).toHaveLength(12);
  });
});
