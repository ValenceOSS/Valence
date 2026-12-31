import { afterEach, describe, expect, it } from "vitest";
import { switchLanguage } from "@ValenceI18n/switchLanguage";
import { t } from "@ValenceI18n/t";

afterEach(() => {
  switchLanguage("en");
});

describe("switchLanguage", () => {
  it("says what the language has, and English for what it does not", () => {
    switchLanguage("de", { "common.cancel": "Abbrechen" });

    expect(t("common.cancel")).toBe("Abbrechen");
    expect(t("common.save")).toBe("Save");
  });

  it("picks the plural form the language uses for a number, and writes the number its way", () => {
    switchLanguage("pl", {
      "common.count.items.one": "{count} pozycja",
      "common.count.items.few": "{count} pozycje",
      "common.count.items.many": "{count} pozycji",
      "common.count.items.other": "{count} pozycji",
    });

    expect(t("common.count.items", { count: 1 })).toBe("1 pozycja");
    expect(t("common.count.items", { count: 3 })).toBe("3 pozycje");
    expect(t("common.count.items", { count: 5 })).toBe("5 pozycji");
    expect(t("common.count.items", { count: 1200 })).toBe("1200 pozycji");
  });
});
