import { describe, expect, it } from "vitest";
import { describeCeiling } from "@ValenceContracts/schemas/LibraryAccess";
import type { LibraryKind } from "@ValenceContracts/schemas/Library";
import type { LibraryReach } from "@ValenceContracts/schemas/LibraryAccess";
import { t } from "@ValenceI18n/t";
import { reachInWords } from "@ValenceClient/profiles/reachInWords";

const shelfOf = (
  change: Partial<LibraryReach> & { kind?: LibraryKind | undefined } = {},
): LibraryReach & { kind?: LibraryKind | undefined } => ({
  id: "00000000-0000-4000-8000-0000000000a1",
  name: "Films",
  mayView: true,
  maximumAge: null,
  allowsUnrated: false,
  ...change,
});

describe("reachInWords", () => {
  it("says there is no access where the profile may not view it", () => {
    expect(reachInWords(shelfOf({ mayView: false, maximumAge: 12 }))).toBe(
      t("screens.libraryReachList.noAccess"),
    );
  });

  it("says there is no limit in a library of films with none set", () => {
    expect(reachInWords(shelfOf({ kind: "movies" }))).toBe(describeCeiling(null));
  });

  it("says the age limit where one is set", () => {
    expect(reachInWords(shelfOf({ kind: "shows", maximumAge: 12 }))).toBe(describeCeiling(12));
  });

  it("says a limit lets unrated titles through where it does", () => {
    expect(reachInWords(shelfOf({ kind: "movies", maximumAge: 8, allowsUnrated: true }))).toBe(
      t("screens.libraryReachList.ceilingAndUnrated", { ceiling: describeCeiling(8) }),
    );
  });

  it("says nothing of unrated titles where there is no limit to let them past", () => {
    expect(reachInWords(shelfOf({ kind: "movies", allowsUnrated: true }))).toBe(
      describeCeiling(null),
    );
  });

  it("says only that a library with no ratings is allowed", () => {
    expect(reachInWords(shelfOf({ kind: "music" }))).toBe(t("common.allowed"));
  });

  it("still says no access to a library with no ratings that is shut", () => {
    expect(reachInWords(shelfOf({ kind: "books", mayView: false }))).toBe(
      t("screens.libraryReachList.noAccess"),
    );
  });

  it("says a limit left on a library with no ratings, rather than hide it", () => {
    expect(reachInWords(shelfOf({ kind: "audiobooks", maximumAge: 15 }))).toBe(describeCeiling(15));
  });

  it("takes a library of unknown kind to be rated", () => {
    expect(reachInWords(shelfOf({ kind: undefined }))).toBe(describeCeiling(null));
  });
});
