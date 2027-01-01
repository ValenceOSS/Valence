import { describe, expect, it } from "vitest";
import { library, mediaItem, series } from "@ValenceServer/db/Schema";
import { aHousehold } from "@ValenceServer/testing/aHousehold";
import { aMediaItemRow } from "@ValenceServer/testing/aMediaItemRow";
import { createDatabaseHiddenService } from "@ValenceServer/hiding/createDatabaseHiddenService";

const STARTING_POSTGRES_MS = 60_000;

describe("createDatabaseHiddenService", { timeout: STARTING_POSTGRES_MS }, () => {
  it("hides a thing once however often it is hidden, beside a hidden library", async () => {
    const { db } = await aHousehold();
    const hiding = createDatabaseHiddenService(db);

    await expect(hiding.hide("pat", { kind: "item", subjectId: "film" })).resolves.toBe(true);
    await expect(hiding.hide("pat", { kind: "item", subjectId: "film" })).resolves.toBe(true);
    await expect(hiding.hide("pat", { kind: "library", subjectId: "music" })).resolves.toBe(true);

    const listed = await hiding.list("pat");

    expect(listed.map((one) => one.subjectId).sort()).toEqual(["film", "music"]);
  });

  it("names a poster for each title, and what kind of library each library is", async () => {
    const { db } = await aHousehold();
    const hiding = createDatabaseHiddenService(db);

    await db.insert(library).values({ id: "telly", name: "Telly", kind: "shows", path: "/telly" });
    await db
      .insert(series)
      .values({ id: "show", libraryId: "telly", key: "show", title: "A Show" });
    await db.insert(mediaItem).values([
      {
        ...aMediaItemRow("second", "telly"),
        seriesId: "show",
        seasonNumber: 1,
        episodeNumber: 2,
        posterUrl: "/p.jpg",
      },
      { ...aMediaItemRow("first", "telly"), seriesId: "show", seasonNumber: 1, episodeNumber: 1 },
    ]);
    await hiding.hide("pat", { kind: "item", subjectId: "film" });
    await hiding.hide("pat", { kind: "series", subjectId: "show" });
    await hiding.hide("pat", { kind: "library", subjectId: "music" });

    const listed = await hiding.list("pat");

    expect(listed.find((one) => one.kind === "item")?.artworkMediaId).toBe("film");
    expect(listed.find((one) => one.kind === "series")?.artworkMediaId).toBe("second");
    expect(listed.find((one) => one.kind === "library")).toMatchObject({
      artworkMediaId: null,
      libraryKind: "music",
    });
  });

  it("refuses to hide what is not there", async () => {
    const { db } = await aHousehold();

    await expect(
      createDatabaseHiddenService(db).hide("pat", { kind: "item", subjectId: "nothing" }),
    ).resolves.toBe(false);
  });

  it("says whether showing something again changed anything", async () => {
    const { db } = await aHousehold();
    const hiding = createDatabaseHiddenService(db);

    await hiding.hide("pat", { kind: "item", subjectId: "film" });

    await expect(hiding.show("pat", { kind: "item", subjectId: "film" })).resolves.toBe(true);
    await expect(hiding.show("pat", { kind: "item", subjectId: "film" })).resolves.toBe(false);
  });
});
