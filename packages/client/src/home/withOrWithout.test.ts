import { describe, expect, it } from "vitest";
import { withOrWithout } from "@ValenceClient/home/withOrWithout";

describe("withOrWithout", () => {
  it("adds an entry at the end, once", () => {
    expect(withOrWithout(["Drama"], "Anime", true)).toEqual(["Drama", "Anime"]);
    expect(withOrWithout(["Anime"], "Anime", true)).toEqual(["Anime"]);
  });

  it("takes an entry out, leaving the rest in order", () => {
    expect(withOrWithout(["Drama", "Anime", "War"], "Anime", false)).toEqual(["Drama", "War"]);
  });
});
