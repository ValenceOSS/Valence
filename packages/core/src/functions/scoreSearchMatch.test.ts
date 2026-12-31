import { describe, expect, it } from "vitest";
import { scoreSearchMatch } from "@ValenceCore/functions/scoreSearchMatch";

const MISTBORN = [
  { text: "Mistborn: The Final Empire", weight: 1 },
  { text: "Brandon Sanderson", weight: 0.8 },
  { text: "Michael Kramer", weight: 0.6 },
];

describe("scoreSearchMatch", () => {
  it("finds a title by its words", () => {
    expect(scoreSearchMatch("final empire", MISTBORN)).not.toBeNull();
  });

  it("finds a title only partly typed", () => {
    expect(scoreSearchMatch("mistb", MISTBORN)).not.toBeNull();
    expect(scoreSearchMatch("the fin", MISTBORN)).not.toBeNull();
  });

  it("forgives a slip of the keyboard", () => {
    expect(scoreSearchMatch("mistbron", MISTBORN)).not.toBeNull();
    expect(scoreSearchMatch("sandersen", MISTBORN)).not.toBeNull();
  });

  it("finds a book by who wrote or reads it", () => {
    expect(scoreSearchMatch("sanderson", MISTBORN)).not.toBeNull();
    expect(scoreSearchMatch("michael kramer", MISTBORN)).not.toBeNull();
  });

  it("finds words spread across the names", () => {
    expect(scoreSearchMatch("sanderson mistborn", MISTBORN)).not.toBeNull();
  });

  it("finds nothing where a word typed is nowhere", () => {
    expect(scoreSearchMatch("dune", MISTBORN)).toBeNull();
    expect(scoreSearchMatch("mistborn herbert", MISTBORN)).toBeNull();
  });

  it("does not take a short word for another a letter away", () => {
    expect(scoreSearchMatch("fin", [{ text: "Fun Home", weight: 1 }])).toBeNull();
    expect(scoreSearchMatch("dune", [{ text: "June", weight: 1 }])).toBeNull();
  });

  it("finds nothing where nothing was typed", () => {
    expect(scoreSearchMatch("  ", MISTBORN)).toBeNull();
  });

  it("scores the whole title above its start, and that above a word inside it", () => {
    const whole = scoreSearchMatch("dune", [{ text: "Dune", weight: 1 }]);
    const start = scoreSearchMatch("dune", [{ text: "Dune Messiah", weight: 1 }]);
    const inside = scoreSearchMatch("dune", [{ text: "Children of Dune", weight: 1 }]);

    expect(whole).toBeGreaterThan(start ?? 0);
    expect(start).toBeGreaterThan(inside ?? 0);
  });

  it("scores the word itself above a slip of it", () => {
    const right = scoreSearchMatch("project hail", [{ text: "Project Hail Mary", weight: 1 }]);
    const slipped = scoreSearchMatch("projcet hail", [{ text: "Project Hail Mary", weight: 1 }]);

    expect(slipped).not.toBeNull();
    expect(right).toBeGreaterThan(slipped ?? 0);
  });

  it("scores a match on the title above one on the narrator", () => {
    const onTitle = scoreSearchMatch("kramer", [
      { text: "Kramer vs Kramer", weight: 1 },
      { text: "Nobody", weight: 0.6 },
    ]);
    const onNarrator = scoreSearchMatch("kramer", MISTBORN);

    expect(onTitle).toBeGreaterThan(onNarrator ?? 0);
  });

  it("ignores accents and case", () => {
    expect(scoreSearchMatch("AMELIE", [{ text: "Amélie", weight: 1 }])).not.toBeNull();
  });
});
