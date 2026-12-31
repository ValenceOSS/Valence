import { describe, expect, it } from "vitest";
import { MusicPreferencesSchema } from "@ValenceContracts/schemas/MusicPreferences";

const SAVED = {
  country: "GB",
  homeCountry: "GB",
  order: ["madeForYou", "quickPicks"],
  hidden: ["popularStations"],
  hero: "recentlyPlayed",
  heroLeavesOutRequests: true,
  blockedArtists: [],
  blockedGenres: [],
};

describe("MusicPreferences", () => {
  it("reads an answer with no blocked artists or genres as blocking none", () => {
    const { blockedArtists: _artists, blockedGenres: _genres, ...older } = SAVED;

    expect(MusicPreferencesSchema.parse(older)).toEqual(SAVED);
  });

  it("refuses a country that is not two capital letters", () => {
    expect(MusicPreferencesSchema.safeParse({ ...SAVED, country: "gbr" }).success).toBe(false);
  });
});
