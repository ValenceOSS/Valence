import { afterEach, describe, expect, it } from "vitest";
import { currentLanguage } from "@ValenceI18n/currentLanguage";
import { switchLanguage } from "@ValenceI18n/switchLanguage";

afterEach(() => {
  switchLanguage("en");
});

describe("currentLanguage", () => {
  it("names the language being spoken", () => {
    expect(currentLanguage()).toBe("en");

    switchLanguage("de", {});

    expect(currentLanguage()).toBe("de");
  });
});
