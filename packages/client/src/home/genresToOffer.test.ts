import { describe, expect, it } from "vitest";
import { genresToOffer } from "@ValenceClient/home/genresToOffer";

describe("genresToOffer", () => {
  it("offers every genre held, and one kept off that is held no longer, each once and in order", () => {
    expect(genresToOffer(["Drama", "Animation"], ["Westerns", "Drama"])).toEqual([
      "Animation",
      "Drama",
      "Westerns",
    ]);
  });
});
