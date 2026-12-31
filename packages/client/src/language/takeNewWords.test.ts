import { afterEach, describe, expect, it } from "vitest";
import { join } from "node:path";
import { addWords } from "@ValenceI18n/addWords";
import { LOCALES } from "@ValenceI18n/LOCALES";
import { readWords } from "@ValenceI18n/readWords";
import { t } from "@ValenceI18n/t";
import { NEW_WORDS } from "@ValenceClient/language/NEW_WORDS";
import { takeNewWords } from "@ValenceClient/language/takeNewWords";

afterEach(() => {
  addWords("en", readWords(join(LOCALES, "en.json")));
});

describe("takeNewWords", () => {
  it("uses the edited words and tells the page about them", () => {
    const told = NEW_WORDS.told;

    takeNewWords({ language: "en", words: { "common.cancel": "Stop" } });

    expect(t("common.cancel")).toBe("Stop");
    expect(NEW_WORDS.told).toBe(told + 1);
  });

  it("ignores anything that is not a language’s words", () => {
    const told = NEW_WORDS.told;

    takeNewWords({ language: "xx", words: {} });
    takeNewWords("nonsense");

    expect(NEW_WORDS.told).toBe(told);
  });
});
