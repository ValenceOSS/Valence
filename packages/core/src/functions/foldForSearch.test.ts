import { describe, expect, it } from "vitest";
import { foldForSearch } from "@ValenceCore/functions/foldForSearch";

describe("foldForSearch", () => {
  it("drops accents and case", () => {
    expect(foldForSearch("Amélie")).toBe("amelie");
  });

  it("spells out letters that are not an accented one", () => {
    expect(foldForSearch("Røyksopp Æon Straße")).toBe("royksopp aeon strasse");
  });

  it("drops the vowel marks of Hebrew and Arabic", () => {
    expect(foldForSearch("שָׁלוֹם")).toBe("שלום");
    expect(foldForSearch("سَلَام")).toBe("سلام");
  });

  it("keeps apart the letters of other scripts that a mark tells apart", () => {
    expect(foldForSearch("ガ")).not.toBe(foldForSearch("カ"));
  });

  it("makes runs of spaces one and trims the ends", () => {
    expect(foldForSearch("  the   Office ")).toBe("the office");
  });
});
