import { afterEach, describe, expect, it } from "vitest";
import { addWords } from "./addWords";
import { readWords } from "./readWords";
import { LOCALES } from "./LOCALES";
import { join } from "node:path";
import { t } from "./t";

afterEach(() => {
  addWords("en", readWords(join(LOCALES, "en.json")));
});

describe("addWords", () => {
  it("uses the new words from then on", () => {
    addWords("en", { "common.cancel": "Stop" });

    expect(t("common.cancel")).toBe("Stop");
  });
});
