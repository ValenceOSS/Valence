import { describe, expect, it } from "vitest";
import { aViewerProfile } from "@ValenceClient/testing/aViewerProfile";
import { t } from "@ValenceI18n/t";
import { marksOf } from "@ValenceClient/profiles/marksOf";

describe("marksOf", () => {
  it("says an owner is an adult and the owner, and no more where nothing else applies", () => {
    expect(marksOf(aViewerProfile({ isOwner: true, hasPin: false }))).toEqual([
      t("screens.householdProfiles.adult"),
      t("screens.householdProfiles.owner"),
    ]);
  });

  it("says a child who may ask for things is a child, and nothing more", () => {
    expect(
      marksOf(aViewerProfile({ isKids: true, isOwner: false, hasPin: false, mayRequest: true })),
    ).toEqual([t("screens.householdProfiles.child")]);
  });

  it("says a profile has a PIN, after who it is", () => {
    expect(marksOf(aViewerProfile({ isOwner: true, hasPin: true }))).toEqual([
      t("screens.householdProfiles.adult"),
      t("screens.householdProfiles.owner"),
      t("screens.whoIsWatching.pin"),
    ]);
  });

  it("says a profile other than the owner may not ask for things, last", () => {
    expect(
      marksOf(aViewerProfile({ isKids: true, isOwner: false, hasPin: true, mayRequest: false })),
    ).toEqual([
      t("screens.householdProfiles.child"),
      t("screens.whoIsWatching.pin"),
      t("screens.householdProfiles.noRequests"),
    ]);
  });

  it("never says the owner may not ask for things", () => {
    expect(marksOf(aViewerProfile({ isOwner: true, mayRequest: false }))).not.toContain(
      t("screens.householdProfiles.noRequests"),
    );
  });
});
