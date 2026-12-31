import { afterEach, describe, expect, it } from "vitest";
import { addWords } from "@ValenceI18n/addWords";
import { readWords } from "@ValenceI18n/readWords";
import { LOCALES } from "@ValenceI18n/LOCALES";
import { join } from "node:path";
import { t } from "@ValenceI18n/t";

afterEach(() => {
  addWords("en", readWords(join(LOCALES, "en.json")));
});

describe("addWords", () => {
  it("uses the new words from then on", () => {
    addWords("en", { "common.cancel": "Stop" });

    expect(t("common.cancel")).toBe("Stop");
  });
});
