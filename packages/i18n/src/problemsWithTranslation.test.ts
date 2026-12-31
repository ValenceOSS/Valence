import { describe, expect, it } from "vitest";
import { problemsWithTranslation } from "@ValenceI18n/problemsWithTranslation";

const ENGLISH = {
  "common.cancel": "Cancel",
  "common.episodes.one": "{count} episode",
  "common.episodes.other": "{count} episodes",
  "people.welcome": "Welcome, {name}",
};

describe("problemsWithTranslation", () => {
  it("finds nothing wrong with a translation of every string", () => {
    expect(
      problemsWithTranslation(ENGLISH, {
        "common.cancel": "Annuler",
        "common.episodes.one": "un épisode",
        "common.episodes.other": "{count} épisodes",
        "people.welcome": "Bienvenue, {name}",
      }),
    ).toEqual([]);
  });

  it("accepts the extra plural forms a language counts with", () => {
    expect(
      problemsWithTranslation(ENGLISH, { ...ENGLISH, "common.episodes.few": "{count} odcinki" }),
    ).toEqual([]);
  });

  it("refuses a missing key and one the English does not have", () => {
    const { "common.cancel": _cancel, ...rest } = ENGLISH;

    expect(problemsWithTranslation(ENGLISH, { ...rest, "common.close": "Fermer" })).toEqual([
      "common.cancel is missing",
      "common.close is not in the English",
    ]);
  });

  it("refuses a gap dropped or invented", () => {
    expect(
      problemsWithTranslation(ENGLISH, { ...ENGLISH, "people.welcome": "Bienvenue, {person}" }),
    ).toEqual(["people.welcome fills {person} where the English fills {name}"]);
  });
});
