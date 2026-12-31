import { describe, expect, it } from "vitest";
import { alignTranslation } from "@ValenceI18n/alignTranslation";

const ENGLISH = {
  "common.cancel": "Cancel",
  "common.episodes.one": "{count} episode",
  "common.episodes.other": "{count} episodes",
};

describe("alignTranslation", () => {
  it("gives a new language the English words to start from", () => {
    expect(alignTranslation(ENGLISH, {})).toEqual(ENGLISH);
  });

  it("keeps the words already translated", () => {
    expect(alignTranslation(ENGLISH, { "common.cancel": "Annuler" })["common.cancel"]).toBe(
      "Annuler",
    );
  });

  it("drops a key the English no longer has", () => {
    expect(Object.keys(alignTranslation(ENGLISH, { "common.close": "Fermer" }))).toEqual([
      "common.cancel",
      "common.episodes.one",
      "common.episodes.other",
    ]);
  });

  it("keeps a language’s extra plural forms just before the .other they belong to", () => {
    expect(
      Object.keys(
        alignTranslation(ENGLISH, {
          "common.episodes.few": "{count} odcinki",
          "common.films.few": "{count} filmy",
        }),
      ),
    ).toEqual([
      "common.cancel",
      "common.episodes.one",
      "common.episodes.few",
      "common.episodes.other",
    ]);
  });
});
