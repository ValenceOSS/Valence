import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { t } from "@ValenceI18n/t";
import { switchLanguage } from "@ValenceI18n/switchLanguage";
import { aStillPlatform } from "@ValenceClient/platform/aStillPlatform";
import { forgetPlatform, installPlatform } from "@ValenceClient/platform/installPlatform";
import { chooseLanguageHere } from "@ValenceClient/language/chooseLanguageHere";
import { startSpeaking } from "@ValenceClient/language/startSpeaking";

beforeEach(() => {
  installPlatform(aStillPlatform());
});

afterEach(() => {
  switchLanguage("en");
  forgetPlatform();
});

describe("startSpeaking", () => {
  it("speaks the first of the device’s languages Valence has", async () => {
    const loadWords = vi.fn(() => Promise.resolve({ "common.cancel": "Abbrechen" }));

    expect(await startSpeaking(["de-AT", "en"], loadWords)).toBe("de");
    expect(loadWords).toHaveBeenCalledWith("de");
    expect(t("common.cancel")).toBe("Abbrechen");
  });

  it("prefers a language chosen on the device over the device’s own", async () => {
    chooseLanguageHere("fr");

    expect(await startSpeaking(["de"], () => Promise.resolve({}))).toBe("fr");
  });

  it("fetches nothing for English", async () => {
    const loadWords = vi.fn(() => Promise.resolve({}));

    expect(await startSpeaking(["en-GB"], loadWords)).toBe("en");
    expect(loadWords).not.toHaveBeenCalled();
  });

  it("falls back to English where the words cannot be fetched", async () => {
    expect(await startSpeaking(["de"], () => Promise.reject(new Error("offline")))).toBe("en");
    expect(t("common.cancel")).toBe("Cancel");
  });
});
