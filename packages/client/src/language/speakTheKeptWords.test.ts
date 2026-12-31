import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { t } from "@ValenceI18n/t";
import { switchLanguage } from "@ValenceI18n/switchLanguage";
import { aStillPlatform } from "@ValenceClient/platform/aStillPlatform";
import {
  forgetPlatform,
  installPlatform,
  platformInUse,
} from "@ValenceClient/platform/installPlatform";
import { KEPT_WORDS_KEY } from "@ValenceClient/language/KEPT_WORDS_KEY";
import { speakTheKeptWords } from "@ValenceClient/language/speakTheKeptWords";

beforeEach(() => {
  installPlatform(aStillPlatform());
  platformInUse().store.write(
    KEPT_WORDS_KEY,
    JSON.stringify({ language: "de", fetchedAt: 0, words: { "common.cancel": "Abbrechen" } }),
  );
});

afterEach(() => {
  switchLanguage("en");
  forgetPlatform();
});

describe("speakTheKeptWords", () => {
  it("speaks the kept words at once where they are the language the device wants", () => {
    expect(speakTheKeptWords(["de-DE"])).toBe("de");
    expect(t("common.cancel")).toBe("Abbrechen");
  });

  it("speaks English until the words of another language arrive", () => {
    expect(speakTheKeptWords(["fr-FR"])).toBe("fr");
    expect(t("common.cancel")).toBe("Cancel");
  });
});
