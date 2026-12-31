import { describe, expect, it } from "vitest";
import { aHousehold } from "@ValenceServer/testing/aHousehold";
import { createDatabaseMusicPreferences } from "@ValenceServer/music/preferences/createDatabaseMusicPreferences";

const STARTING_POSTGRES_MS = 60_000;

describe("createDatabaseMusicPreferences", { timeout: STARTING_POSTGRES_MS }, () => {
  it("reads a profile that chose nothing as choosing nothing, in the server’s country", async () => {
    const { db } = await aHousehold();
    const preferences = createDatabaseMusicPreferences(db, () => Promise.resolve("gb"));

    await expect(preferences.read("pat")).resolves.toEqual({
      country: null,
      homeCountry: "GB",
      order: [],
      hidden: [],
      hero: null,
      heroLeavesOutRequests: true,
      blockedArtists: [],
      blockedGenres: [],
    });
  });

  it("keeps each change by itself, leaving what it did not name as it was", async () => {
    const { db } = await aHousehold();
    const preferences = createDatabaseMusicPreferences(db, () => Promise.resolve("GB"));

    await preferences.change("pat", { country: "SE", hidden: ["popularStations"] });
    const changed = await preferences.change("pat", { hero: "off", order: ["madeForYou"] });

    expect(changed).toEqual({
      country: "SE",
      homeCountry: "SE",
      order: ["madeForYou"],
      hidden: ["popularStations"],
      hero: "off",
      heroLeavesOutRequests: true,
      blockedArtists: [],
      blockedGenres: [],
    });
  });

  it("falls back to the server’s country once the profile’s own is taken away", async () => {
    const { db } = await aHousehold();
    const preferences = createDatabaseMusicPreferences(db, () => Promise.resolve("US"));

    await preferences.change("pat", { country: "SE" });

    await expect(preferences.change("pat", { country: null })).resolves.toMatchObject({
      country: null,
      homeCountry: "US",
    });
  });

  it("has no country to start from where the server has none either", async () => {
    const { db } = await aHousehold();
    const preferences = createDatabaseMusicPreferences(db, () => Promise.resolve(null));

    await expect(preferences.read("pat")).resolves.toMatchObject({ homeCountry: null });
  });
});
