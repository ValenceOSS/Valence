import { describe, expect, it } from "vitest";
import { sortWords } from "@ValenceI18n/sortWords";

describe("sortWords", () => {
  it("puts the words in key order", () => {
    expect(Object.keys(sortWords({ "common.save": "Save", "common.cancel": "Cancel" }))).toEqual([
      "common.cancel",
      "common.save",
    ]);
  });
});
