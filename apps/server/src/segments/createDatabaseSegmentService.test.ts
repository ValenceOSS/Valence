import { describe, expect, it } from "vitest";
import { aMigratedDatabase } from "@ValenceServer/db/aMigratedDatabase";
import { library, mediaItem, series } from "@ValenceServer/db/Schema";
import { aMediaItemRow } from "@ValenceServer/testing/aMediaItemRow";
import { createDatabaseSegmentService } from "@ValenceServer/segments/createDatabaseSegmentService";

const STARTING_DATABASE_MS = 60_000;

/**
 * A segment service over a fresh database holding a film with chapters, and a season of three
 * episodes beside an extra and an episode of the next season.
 *
 * @param splitsAtScenes - Whether films without chapters are split at their scenes.
 * @returns The service.
 */
const aService = async (splitsAtScenes = false) => {
  const db = await aMigratedDatabase();

  await db.insert(library).values({ id: "lib", name: "Everything", kind: "shows", path: "/lib" });
  await db
    .insert(series)
    .values({ id: "show", libraryId: "lib", key: "folder:Show", title: "Show" });
  await db.insert(mediaItem).values([
    {
      ...aMediaItemRow("film", "lib"),
      chapters: [{ title: "Opening", startSeconds: 0, endSeconds: 90 }],
    },
    ...["e1", "e2", "e3"].map((id) => ({
      ...aMediaItemRow(id, "lib"),
      seriesId: "show",
      seasonNumber: 1,
    })),
    {
      ...aMediaItemRow("split", "lib"),
      durationSeconds: 1000,
      foundChapters: {
        foundBy: "scenes",
        tried: ["scenes"],
        lookedAt: "2026-12-22T00:00:00.000Z",
        lastsSeconds: 1000,
        chapters: [{ title: null, startSeconds: 0, endSeconds: 1000 }],
      },
    },
    { ...aMediaItemRow("extra", "lib"), seriesId: "show", seasonNumber: 1, extraKind: "clip" },
    { ...aMediaItemRow("next", "lib"), seriesId: "show", seasonNumber: 2 },
  ]);

  return createDatabaseSegmentService(db, () => Promise.resolve(splitsAtScenes));
};

describe("createDatabaseSegmentService", () => {
  it(
    "keeps what was found and what was set by hand for the same stretch, and plays the one set by hand",
    async () => {
      const service = await aService();

      await service.replace("film", [
        { kind: "intro", startSeconds: 0, endSeconds: 90, source: "chapter" },
        { kind: "intro", startSeconds: 2, endSeconds: 88, source: "fingerprint" },
        { kind: "intro", startSeconds: 5, endSeconds: 85, source: "manual" },
        { kind: "credits", startSeconds: 0, endSeconds: 0, source: "manual" },
        { kind: "credits", startSeconds: 5000, endSeconds: 5400, source: "chapter" },
      ]);

      await expect(service.held("film")).resolves.toHaveLength(5);
      await expect(service.list("film")).resolves.toEqual([
        { kind: "intro", startSeconds: 5, endSeconds: 85, source: "manual" },
      ]);

      await service.replace("film", [
        { kind: "intro", startSeconds: 0, endSeconds: 90, source: "chapter" },
      ]);

      await expect(service.list("film")).resolves.toEqual([
        { kind: "intro", startSeconds: 0, endSeconds: 90, source: "fingerprint" },
      ]);
    },
    STARTING_DATABASE_MS,
  );

  it(
    "reads the chapters a file carries",
    async () => {
      const service = await aService();

      await expect(service.chapters("film")).resolves.toEqual([
        { title: "Opening", startSeconds: 0, endSeconds: 90 },
      ]);
      await expect(service.chapters("e1")).resolves.toEqual([]);
    },
    STARTING_DATABASE_MS,
  );

  it(
    "splits a film without chapters only while the server splits films",
    async () => {
      await expect((await aService()).chapters("split")).resolves.toEqual([]);
      await expect((await aService(true)).chapters("split")).resolves.toHaveLength(1);
    },
    STARTING_DATABASE_MS,
  );

  it(
    "finds the episodes of an item’s season, leaving out extras and other seasons",
    async () => {
      const service = await aService();

      expect((await service.seasonOf("e2")).toSorted()).toEqual(["e1", "e2", "e3"]);
      await expect(service.seasonOf("e2")).resolves.toHaveLength(3);
      expect((await service.seasonOf("e2"))[0]).toBe("e2");
      await expect(service.seasonOf("film")).resolves.toEqual(["film"]);
      await expect(service.seasonOf("nothing")).resolves.toEqual([]);
    },
    STARTING_DATABASE_MS,
  );
});
