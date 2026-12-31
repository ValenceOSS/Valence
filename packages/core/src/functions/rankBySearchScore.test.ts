import { describe, expect, it } from "vitest";
import { rankBySearchScore } from "@ValenceCore/functions/rankBySearchScore";

const byTitle = (title: string) => [{ text: title, weight: 1 }];

describe("rankBySearchScore", () => {
  it("puts the closest answer first", () => {
    expect(
      rankBySearchScore(["Children of Dune", "Dune Messiah", "Dune"], "dune", byTitle),
    ).toEqual(["Dune", "Dune Messiah", "Children of Dune"]);
  });

  it("finds a title through a typo, above one that does not answer", () => {
    expect(rankBySearchScore(["Mars Rising", "The Martian"], "the martain", byTitle)).toEqual([
      "The Martian",
      "Mars Rising",
    ]);
  });

  it("keeps what does not answer at the end, in the order it came", () => {
    expect(rankBySearchScore(["Elsewhere", "Dune", "Nowhere"], "dune", byTitle)).toEqual([
      "Dune",
      "Elsewhere",
      "Nowhere",
    ]);
  });

  it("keeps equal answers in the order they came", () => {
    expect(
      rankBySearchScore(
        ["Dune", "Dune"].map((title, at) => ({ title, at })),
        "dune",
        (one) => byTitle(one.title),
      ).map((one) => one.at),
    ).toEqual([0, 1]);
  });
});
