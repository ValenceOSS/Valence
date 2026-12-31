import { describe, expect, it } from "vitest";
import { aHousehold } from "@ValenceServer/testing/aHousehold";
import { createDatabaseHomePreferences } from "@ValenceServer/home/createDatabaseHomePreferences";

const STARTING_POSTGRES_MS = 60_000;

const ANIME = "7c1d1a52-3c6e-4f0b-9d55-1b2f4a7e9c01";

describe("createDatabaseHomePreferences", { timeout: STARTING_POSTGRES_MS }, () => {
  it("reads a profile that chose nothing as keeping nothing off its home page", async () => {
    const { db } = await aHousehold();

    await expect(createDatabaseHomePreferences(db).read("pat")).resolves.toEqual({
      leftOutLibraryIds: [],
      leftOutGenres: [],
      leftOutSections: [],
    });
  });

  it("keeps each change by itself, leaving the list it did not name as it was", async () => {
    const { db } = await aHousehold();
    const preferences = createDatabaseHomePreferences(db);

    await preferences.change("pat", { leftOutLibraryIds: [ANIME] });

    await expect(
      preferences.change("pat", { leftOutGenres: ["Animation", "Animation"] }),
    ).resolves.toEqual({
      leftOutLibraryIds: [ANIME],
      leftOutGenres: ["Animation"],
      leftOutSections: [],
    });
    await expect(
      preferences.change("pat", { leftOutSections: ["audiobooks", "audiobooks"] }),
    ).resolves.toEqual({
      leftOutLibraryIds: [ANIME],
      leftOutGenres: ["Animation"],
      leftOutSections: ["audiobooks"],
    });
  });

  it("keeps each profile’s choices to itself", async () => {
    const { db } = await aHousehold();
    const preferences = createDatabaseHomePreferences(db);

    await preferences.change("pat", { leftOutGenres: ["Animation"] });

    await expect(preferences.read("sam")).resolves.toEqual({
      leftOutLibraryIds: [],
      leftOutGenres: [],
      leftOutSections: [],
    });
  });
});
