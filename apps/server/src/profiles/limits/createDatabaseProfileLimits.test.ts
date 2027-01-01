import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { aMigratedDatabase } from "@ValenceServer/db/aMigratedDatabase";
import { library, mediaItem, series, user, viewerProfile } from "@ValenceServer/db/Schema";
import { aMediaItemRow } from "@ValenceServer/testing/aMediaItemRow";
import { createDatabaseProfileLimits } from "@ValenceServer/profiles/limits/createDatabaseProfileLimits";

const STARTING_POSTGRES_MS = 60_000;

const CEILING = { libraryId: "films", maximumAge: 12, allowsUnrated: false };

const FILM = { kind: "item", subjectId: "arrival" } as const;

const SHOW = { kind: "series", subjectId: "a-show" } as const;

/**
 * Profile limits over a fresh database holding one account, two profiles, three libraries, a film
 * and a series.
 *
 * @returns The limits, and the database behind them.
 */
const aStore = async () => {
  const db = await aMigratedDatabase();

  await db.insert(user).values({ id: "dan", name: "Dan", email: "dan@example.com" });
  await db.insert(viewerProfile).values([
    { id: "parent", userId: "dan", name: "Parent", colour: "red", isOwner: true },
    { id: "kid", userId: "dan", name: "Kid", colour: "red" },
  ]);
  await db.insert(library).values([
    { id: "films", name: "Films", kind: "movies", path: "/films" },
    { id: "shows", name: "Shows", kind: "shows", path: "/shows" },
    { id: "music", name: "Music", kind: "music", path: "/music" },
  ]);
  await db.insert(mediaItem).values({ ...aMediaItemRow("arrival", "films"), title: "Arrival" });
  await db
    .insert(series)
    .values({ id: "a-show", libraryId: "shows", key: "a-show", title: "A Show" });

  return { db, limits: createDatabaseProfileLimits(db) };
};

describe("createDatabaseProfileLimits", () => {
  it(
    "keeps a profile out of a library once, however often it is asked, and lets it back",
    async () => {
      const { limits } = await aStore();

      await expect(limits.refusedLibraries("kid")).resolves.toEqual([]);

      await limits.refuseLibrary("kid", "films");
      await limits.refuseLibrary("kid", "films");
      await limits.refuseLibrary("kid", "music");

      expect([...(await limits.refusedLibraries("kid"))].sort()).toEqual(["films", "music"]);

      await limits.allowLibrary("kid", "films");
      await limits.allowLibrary("kid", "shows");

      await expect(limits.refusedLibraries("kid")).resolves.toEqual(["music"]);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "keeps one profile’s limits from another’s",
    async () => {
      const { limits } = await aStore();

      await limits.refuseLibrary("kid", "films");
      await limits.setCeiling("kid", CEILING);

      await expect(limits.refusedLibraries("parent")).resolves.toEqual([]);
      await expect(limits.ceilingsFor("parent")).resolves.toEqual([]);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "keeps one cap per library, the latest, and lifts one without the others",
    async () => {
      const { limits } = await aStore();

      await expect(limits.ceilingsFor("kid")).resolves.toEqual([]);

      await limits.setCeiling("kid", CEILING);
      await limits.setCeiling("kid", { ...CEILING, maximumAge: 15, allowsUnrated: true });
      await limits.setCeiling("kid", { libraryId: "shows", maximumAge: 7, allowsUnrated: false });

      expect(
        [...(await limits.ceilingsFor("kid"))].sort((one, other) =>
          one.libraryId.localeCompare(other.libraryId),
        ),
      ).toEqual([
        { libraryId: "films", maximumAge: 15, allowsUnrated: true },
        { libraryId: "shows", maximumAge: 7, allowsUnrated: false },
      ]);

      await limits.clearCeiling("kid", "films");
      await limits.clearCeiling("kid", "music");

      await expect(limits.ceilingsFor("kid")).resolves.toEqual([
        { libraryId: "shows", maximumAge: 7, allowsUnrated: false },
      ]);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "refuses a cap above the oldest age anything is certificated for",
    async () => {
      const { limits } = await aStore();

      await expect(limits.setCeiling("kid", { ...CEILING, maximumAge: 22 })).rejects.toThrow();
      await expect(limits.ceilingsFor("kid")).resolves.toEqual([]);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "forgets a profile’s limits with the profile, and a library’s with the library",
    async () => {
      const { db, limits } = await aStore();

      await limits.refuseLibrary("kid", "films");
      await limits.setCeiling("kid", { libraryId: "shows", maximumAge: 7, allowsUnrated: false });
      await db.delete(library).where(eq(library.id, "films"));

      await expect(limits.refusedLibraries("kid")).resolves.toEqual([]);

      await db.delete(viewerProfile).where(eq(viewerProfile.id, "kid"));

      await expect(limits.ceilingsFor("kid")).resolves.toEqual([]);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "allows or denies a single title for a profile, once per title, the latest",
    async () => {
      const { limits } = await aStore();

      await expect(limits.titleExceptionsFor("kid")).resolves.toEqual([]);
      await expect(limits.setTitleException("kid", SHOW, "allow")).resolves.toBe(true);
      await expect(limits.setTitleException("kid", FILM, "allow")).resolves.toBe(true);
      await expect(limits.setTitleException("kid", SHOW, "deny")).resolves.toBe(true);

      expect(
        [...(await limits.titleExceptionsFor("kid"))].sort((one, other) =>
          one.kind.localeCompare(other.kind),
        ),
      ).toEqual([
        {
          kind: "item",
          subjectId: "arrival",
          title: "Arrival",
          effect: "allow",
          artworkMediaId: "arrival",
        },
        {
          kind: "series",
          subjectId: "a-show",
          title: "A Show",
          effect: "deny",
          artworkMediaId: null,
        },
      ]);
      await expect(limits.titleExceptionsFor("parent")).resolves.toEqual([]);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "has nothing to allow or deny that the library does not hold",
    async () => {
      const { limits } = await aStore();

      await expect(
        limits.setTitleException("kid", { kind: "item", subjectId: "a-show" }, "deny"),
      ).resolves.toBe(false);
      await expect(
        limits.setTitleException("kid", { kind: "series", subjectId: "nowhere" }, "deny"),
      ).resolves.toBe(false);
      await expect(limits.titleExceptionsFor("kid")).resolves.toEqual([]);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "forgets a single title, saying whether there was one to forget",
    async () => {
      const { limits } = await aStore();

      await limits.setTitleException("kid", FILM, "deny");
      await limits.setTitleException("kid", SHOW, "deny");

      await expect(limits.clearTitleException("kid", FILM)).resolves.toBe(true);
      await expect(limits.clearTitleException("kid", FILM)).resolves.toBe(false);
      await expect(limits.titleExceptionsFor("kid")).resolves.toEqual([
        {
          kind: "series",
          subjectId: "a-show",
          title: "A Show",
          effect: "deny",
          artworkMediaId: null,
        },
      ]);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "forgets a profile’s single titles with the title, and with the profile",
    async () => {
      const { db, limits } = await aStore();

      await limits.setTitleException("kid", FILM, "deny");
      await limits.setTitleException("kid", SHOW, "allow");
      await db.delete(mediaItem).where(eq(mediaItem.id, "arrival"));

      await expect(limits.titleExceptionsFor("kid")).resolves.toEqual([
        {
          kind: "series",
          subjectId: "a-show",
          title: "A Show",
          effect: "allow",
          artworkMediaId: null,
        },
      ]);

      await db.delete(viewerProfile).where(eq(viewerProfile.id, "kid"));

      await expect(limits.titleExceptionsFor("kid")).resolves.toEqual([]);
    },
    STARTING_POSTGRES_MS,
  );
});
