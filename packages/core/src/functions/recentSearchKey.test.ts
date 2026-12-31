import { describe, expect, it } from "vitest";
import { recentSearchKey } from "@ValenceCore/functions/recentSearchKey";

describe("recentSearchKey", () => {
  it("reads the same words with other capitals and spacing as one search", () => {
    expect(recentSearchKey("  The   Office ")).toBe(recentSearchKey("the office"));
    expect(recentSearchKey("the office")).not.toBe(recentSearchKey("theoffice"));
  });
});
