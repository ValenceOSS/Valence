import { describe, expect, it } from "vitest";
import { aMigratedDatabase } from "@ValenceServer/db/aMigratedDatabase";
import { library, libraryBlock, user, viewerProfile } from "@ValenceServer/db/Schema";
import { createDatabaseProfileLimits } from "@ValenceServer/profiles/limits/createDatabaseProfileLimits";
import { keepKidsFromLibrary } from "@ValenceServer/profiles/limits/keepKidsFromLibrary";

const STARTING_POSTGRES_MS = 60_000;

/**
 * A database holding two accounts, one with a child profile beside its owner and one with a child
 * kept from a library by its administrator, and libraries of each kind that matters.
 *
 * @returns The database, and the limits read from it.
 */
const aHousehold = async () => {
  const db = await aMigratedDatabase();

  await db.insert(user).values([
    { id: "dan", name: "Dan", email: "dan@example.com" },
    { id: "sam", name: "Sam", email: "sam@example.com" },
  ]);
  await db.insert(viewerProfile).values([
    { id: "parent", userId: "dan", name: "Parent", colour: "red", isOwner: true },
    { id: "kid", userId: "dan", name: "Kid", colour: "red", isKids: true },
    { id: "other-kid", userId: "sam", name: "Other", colour: "red", isKids: true },
  ]);
  await db.insert(library).values([
    { id: "films", name: "Films", kind: "movies", path: "/films" },
    { id: "stories", name: "Stories", kind: "audiobooks", path: "/stories" },
    { id: "songs", name: "Songs", kind: "music", path: "/songs" },
  ]);
  await db.insert(libraryBlock).values({ userId: "sam", libraryId: "films" });

  return { db, limits: createDatabaseProfileLimits(db) };
};

describe("keepKidsFromLibrary", () => {
  it(
    "holds every child that can reach an age-rated library to the kids’ ceiling, and nobody else",
    async () => {
      const { db, limits } = await aHousehold();

      await keepKidsFromLibrary(db, "films");

      await expect(limits.ceilingsFor("kid")).resolves.toEqual([
        { libraryId: "films", maximumAge: 12, allowsUnrated: false },
      ]);
      await expect(limits.ceilingsFor("parent")).resolves.toEqual([]);
      await expect(limits.ceilingsFor("other-kid")).resolves.toEqual([]);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "keeps a child from a book or audiobook library, and leaves other kinds alone",
    async () => {
      const { db, limits } = await aHousehold();

      await keepKidsFromLibrary(db, "stories");
      await keepKidsFromLibrary(db, "songs");

      expect([...(await limits.refusedLibraries("kid"))].sort()).toEqual(["stories"]);
      await expect(limits.ceilingsFor("kid")).resolves.toEqual([]);
      await expect(limits.refusedLibraries("parent")).resolves.toEqual([]);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "keeps a limit the owner already set, and reaches one account alone where asked",
    async () => {
      const { db, limits } = await aHousehold();

      await limits.setCeiling("kid", { libraryId: "films", maximumAge: 7, allowsUnrated: false });
      await db.delete(libraryBlock);
      await keepKidsFromLibrary(db, "films", "sam");

      await expect(limits.ceilingsFor("kid")).resolves.toEqual([
        { libraryId: "films", maximumAge: 7, allowsUnrated: false },
      ]);
      await expect(limits.ceilingsFor("other-kid")).resolves.toEqual([
        { libraryId: "films", maximumAge: 12, allowsUnrated: false },
      ]);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "does nothing for a library that is not there",
    async () => {
      const { db, limits } = await aHousehold();

      await keepKidsFromLibrary(db, "gone");

      await expect(limits.ceilingsFor("kid")).resolves.toEqual([]);
    },
    STARTING_POSTGRES_MS,
  );
});
