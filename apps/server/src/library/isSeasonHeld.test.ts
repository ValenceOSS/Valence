import { describe, expect, it } from "vitest";
import { aMigratedDatabase } from "@ValenceServer/db/aMigratedDatabase";
import { library, mediaItem, seasonSource, series } from "@ValenceServer/db/Schema";
import { aMediaItemRow } from "@ValenceServer/testing/aMediaItemRow";
import { isSeasonHeld } from "@ValenceServer/library/isSeasonHeld";

const STARTING_THE_DATABASE_MS = 60_000;

describe("isSeasonHeld", { timeout: STARTING_THE_DATABASE_MS }, () => {
  it("leaves out a matched season with no files, or only missing ones or extras", async () => {
    const db = await aMigratedDatabase();
    const row = (id: string, seasonNumber: number) => ({
      ...aMediaItemRow(id, "lib"),
      seriesId: "show",
      seasonNumber,
    });

    await db.insert(library).values({ id: "lib", name: "Shows", kind: "shows", path: "/shows" });
    await db
      .insert(series)
      .values({ id: "show", libraryId: "lib", key: "folder:/shows/Show", title: "Show" });
    await db
      .insert(mediaItem)
      .values([
        row("here", 1),
        { ...row("gone", 2), missingSince: new Date() },
        { ...row("extra", 3), extraKind: "trailer" },
      ]);
    await db.insert(seasonSource).values(
      [1, 2, 3, 4].map((seasonNumber) => ({
        seriesId: "show",
        seasonNumber,
        externalId: "900",
        externalSeason: seasonNumber,
        title: "Other",
      })),
    );

    await expect(
      db.select({ season: seasonSource.seasonNumber }).from(seasonSource).where(isSeasonHeld(db)),
    ).resolves.toEqual([{ season: 1 }]);
  });
});
