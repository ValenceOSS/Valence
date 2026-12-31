import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { t } from "@ValenceI18n/t";
import { switchLanguage } from "@ValenceI18n/switchLanguage";
import { aStillPlatform } from "@ValenceClient/platform/aStillPlatform";
import { forgetPlatform, installPlatform } from "@ValenceClient/platform/installPlatform";
import { changeLanguage } from "@ValenceClient/language/changeLanguage";
import { chosenLanguageHere } from "@ValenceClient/language/chosenLanguageHere";
import { NEW_WORDS } from "@ValenceClient/language/NEW_WORDS";

beforeEach(() => {
  installPlatform(aStillPlatform());
  vi.stubGlobal("navigator", { languages: ["en-GB"] });
});

afterEach(() => {
  switchLanguage("en");
  forgetPlatform();
  vi.unstubAllGlobals();
});

describe("changeLanguage", () => {
  it("fetches a new language from the server, speaks it and has the app drawn again", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(new Response(JSON.stringify({ "common.cancel": "Annuler" })))),
    );
    const told = NEW_WORDS.told;

    expect(await changeLanguage("fr")).toBe("fr");
    expect(chosenLanguageHere()).toBe("fr");
    expect(t("common.cancel")).toBe("Annuler");
    expect(NEW_WORDS.told).toBeGreaterThan(told);
  });

  it("goes back to following the device, which here speaks English", async () => {
    expect(await changeLanguage("device")).toBe("en");
    expect(chosenLanguageHere()).toBeNull();
    expect(t("common.cancel")).toBe("Cancel");
  });

  it("speaks English where the server cannot send the words", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new Error("offline"))),
    );

    expect(await changeLanguage("de")).toBe("de");
    expect(t("common.cancel")).toBe("Cancel");
  });
});
