import { describe, expect, it } from "vitest";
import { searchFormsOf } from "@ValenceCore/functions/searchFormsOf";

describe("searchFormsOf", () => {
  it("reads each mark as a space, and as nothing", () => {
    expect(searchFormsOf("Spider-Man: Homecoming")).toEqual({
      parted: "spider man homecoming",
      joined: "spiderman homecoming",
    });
  });

  it("takes an apostrophe out of both, straight or curly", () => {
    expect(searchFormsOf("Ocean's")).toEqual({ parted: "oceans", joined: "oceans" });
    expect(searchFormsOf("Ocean’s")).toEqual({ parted: "oceans", joined: "oceans" });
  });

  it('reads an ampersand as "and"', () => {
    expect(searchFormsOf("Law & Order").parted).toBe("law and order");
  });

  it("reads any width of ampersand the same, and one typed alone as punctuation", () => {
    expect(searchFormsOf("Law ＆ Order").parted).toBe("law and order");
    expect(searchFormsOf("& &")).toEqual({ parted: "", joined: "" });
  });

  it("drops accents", () => {
    expect(searchFormsOf("Amélie").joined).toBe("amelie");
  });

  it("holds nothing where there is only punctuation", () => {
    expect(searchFormsOf(" ?! ")).toEqual({ parted: "", joined: "" });
  });
});
