import { describe, expect, it } from "vitest";
import { languageInEnglish } from "@ValenceCore/functions/languageInEnglish";

describe("languageInEnglish", () => {
  it("names a language in English", () => {
    expect(languageInEnglish("vi")).toBe("Vietnamese");
  });

  it("is nothing for a code no language has", () => {
    expect(languageInEnglish("qqq")).toBeNull();
  });

  it("is nothing, rather than an error, for what is not a code", () => {
    expect(languageInEnglish("tiếng việt")).toBeNull();
  });
});
