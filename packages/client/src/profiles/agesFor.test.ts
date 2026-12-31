import { describe, expect, it } from "vitest";
import { KIDS_HIGHEST_AGE } from "@ValenceContracts/constants/KIDS_HIGHEST_AGE";
import type { ProfileLibrary } from "@ValenceContracts/schemas/ProfileLibraries";
import { t } from "@ValenceI18n/t";
import { agesFor } from "@ValenceClient/profiles/agesFor";

const shelfOf = (change: Partial<ProfileLibrary> = {}): ProfileLibrary => ({
  id: "00000000-0000-4000-8000-0000000000a1",
  name: "Films",
  kind: "movies",
  mayView: true,
  maximumAge: null,
  allowsUnrated: false,
  accountMaximumAge: null,
  ...change,
});

const idsOf = (choices: readonly { id: string }[]): string[] => choices.map((choice) => choice.id);

describe("agesFor", () => {
  it("offers every age and no limit to an adult in a library the account may see all of", () => {
    expect(idsOf(agesFor(shelfOf(), false))).toEqual(["none", "0", "8", "12", "15", "18"]);
  });

  it("offers no age above the account’s own, leaving the account’s limit to hold", () => {
    expect(idsOf(agesFor(shelfOf({ accountMaximumAge: 12 }), false))).toEqual([
      "none",
      "0",
      "8",
      "12",
    ]);
  });

  it("holds a child to a child’s ages, with no “no limit”", () => {
    const ages = idsOf(agesFor(shelfOf({ kind: "shows" }), true));

    expect(ages).toEqual(["0", "8", "12"]);
    expect(ages.every((id) => Number.parseInt(id, 10) <= KIDS_HIGHEST_AGE)).toBe(true);
  });

  it("holds a child to the lower of a child’s ages and the account’s", () => {
    expect(idsOf(agesFor(shelfOf({ kind: "anime", accountMaximumAge: 8 }), true))).toEqual([
      "0",
      "8",
    ]);
  });

  it("holds a child in a library of unknown kind only to the account’s age", () => {
    expect(idsOf(agesFor(shelfOf({ kind: undefined }), true))).toEqual([
      "none",
      "0",
      "8",
      "12",
      "15",
      "18",
    ]);
  });

  it.each(["music", "books", "audiobooks"] as const)(
    "offers one “Allowed” choice in a library of %s, child or not",
    (kind) => {
      const expected = [
        {
          id: "none",
          label: t("common.allowed"),
          detail: t("screens.adminArea.ageChoices.anythingInThisLibrary"),
        },
      ];

      expect(agesFor(shelfOf({ kind, accountMaximumAge: 8 }), false)).toEqual(expected);
      expect(agesFor(shelfOf({ kind }), true)).toEqual(expected);
    },
  );
});
