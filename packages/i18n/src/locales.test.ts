import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { LOCALES } from "@ValenceI18n/LOCALES";
import { problemsWithEnglish } from "@ValenceI18n/problemsWithEnglish";
import { readWords } from "@ValenceI18n/readWords";

describe("the English strings", () => {
  it("have a note for every key, and no key or text written twice, in key order", () => {
    expect(
      problemsWithEnglish(
        readWords(join(LOCALES, "en.json")),
        readWords(join(LOCALES, "notes.json")),
      ),
    ).toEqual([]);
  });
});
