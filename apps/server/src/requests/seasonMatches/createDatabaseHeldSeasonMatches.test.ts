import { describe, expect, it } from "vitest";
import { aMigratedDatabase } from "@ValenceServer/db/aMigratedDatabase";
import { library, mediaItem, seasonSource, series } from "@ValenceServer/db/Schema";
import { aMediaItemRow } from "@ValenceServer/testing/aMediaItemRow";
import { createDatabaseHeldSeasonMatches } from "@ValenceServer/requests/seasonMatches/createDatabaseHeldSeasonMatches";

const STARTING_THE_DATABASE_MS = 60_000;

describe("createDatabaseHeldSeasonMatches", { timeout: STARTING_THE_DATABASE_MS }, () => {
  it("reads each matched season with the files still there, and none of one with none", async () => {
    const db = await aMigratedDatabase();
    const setAt = new Date("2026-12-10T00:00:00.000Z");
    const source = { seriesId: "show", externalId: "900", title: "Other", year: 2024, setAt };
    const row = (id: string, seasonNumber: number) => ({
      ...aMediaItemRow(id, "lib"),
      seriesId: "show",
      seasonNumber,
      episodeNumber: 1,
    });

    await db.insert(library).values({ id: "lib", name: "Shows", kind: "shows", path: "/shows" });
    await db.insert(series).values({
      id: "show",
      libraryId: "lib",
      key: "folder:/shows/Show",
      title: "Show",
      externalId: "42",
    });
    await db
      .insert(mediaItem)
      .values([row("here", 2), { ...row("gone", 3), missingSince: setAt }, row("unmatched", 4)]);
    await db.insert(seasonSource).values([
      { ...source, seasonNumber: 2, externalSeason: 2 },
      { ...source, seasonNumber: 3, externalSeason: 3 },
    ]);

    await expect(createDatabaseHeldSeasonMatches(db)()).resolves.toEqual([
      {
        showId: "42",
        season: 2,
        setAt,
        files: [{ mediaId: "here", path: "/lib/here.mkv", episode: 1 }],
      },
    ]);
  });
});
