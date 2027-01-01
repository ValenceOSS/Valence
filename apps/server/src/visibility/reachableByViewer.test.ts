import { describe, expect, it } from "vitest";
import { profileAgeCeiling, profileLibraryBlock, viewerProfile } from "@ValenceServer/db/Schema";
import type { AnyValenceDatabase } from "@ValenceServer/db/AnyValenceDatabase";
import { reachableByViewer } from "@ValenceServer/visibility/reachableByViewer";
import { aVisibilityPlayground } from "@ValenceServer/visibility/aVisibilityPlayground";

const STARTING_POSTGRES_MS = 60_000;

/**
 * The visibility playground, with a profile for the teenager and the administrator, and a way to
 * narrow any profile in it.
 *
 * @returns The playground, its viewers with their profiles, and what narrows a profile.
 */
const aPlaygroundWithProfiles = async () => {
  const playground = await aVisibilityPlayground();
  const reached: AnyValenceDatabase[] = [];

  await playground.librariesKeptBy((db) => {
    reached.push(db);

    return undefined;
  });

  for (const db of reached) {
    await db.insert(viewerProfile).values([
      { id: "teen-face", userId: "teen", name: "Teen", colour: "red" },
      { id: "admin-face", userId: "admin", name: "Admin", colour: "red", isOwner: true },
    ]);
  }

  return {
    ...playground,
    viewers: {
      ...playground.viewers,
      teenAsAProfile: { ...playground.viewers.teen, profileId: "teen-face" },
      adminAsAProfile: { ...playground.viewers.admin, profileId: "admin-face" },
    },
    keepOut: async (profileId: string, libraryId: string) => {
      for (const db of reached) {
        await db.insert(profileLibraryBlock).values({ profileId, libraryId });
      }
    },
    cap: async (
      profileId: string,
      libraryId: string,
      maximumAge: number,
      allowsUnrated = false,
    ) => {
      for (const db of reached) {
        await db
          .insert(profileAgeCeiling)
          .values({ profileId, libraryId, maximumAge, allowsUnrated });
      }
    },
  };
};

describe("what an account may reach, on a database", () => {
  it(
    "keeps a child out of a library they were kept from and above their ceiling",
    async () => {
      const { viewers, itemsKeptBy } = await aVisibilityPlayground();

      expect(await itemsKeptBy((db) => reachableByViewer(db, viewers.kid))).toStrictEqual([
        "cartoon",
        "episode-15",
        "song",
      ]);
      expect(await itemsKeptBy((db) => reachableByViewer(db, viewers.teen))).toStrictEqual([
        "cartoon",
        "episode-15",
        "film-12",
        "film-unrated",
        "locked-film",
        "song",
      ]);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "lets an administrator, a share guest and the server reach everything",
    async () => {
      const { viewers, itemsKeptBy } = await aVisibilityPlayground();

      for (const viewer of [
        viewers.admin,
        viewers.adminWatchingAsKid,
        viewers.guest,
        viewers.server,
      ]) {
        expect(await itemsKeptBy((db) => reachableByViewer(db, viewer))).toHaveLength(7);
      }
    },
    STARTING_POSTGRES_MS,
  );
});

describe("what a profile may reach, on a database", () => {
  it(
    "keeps a profile out of a library its owner kept it from",
    async () => {
      const { viewers, itemsKeptBy, keepOut } = await aPlaygroundWithProfiles();

      await keepOut("teen-face", "kids");

      expect(
        await itemsKeptBy((db) => reachableByViewer(db, viewers.teenAsAProfile)),
      ).toStrictEqual(["episode-15", "film-12", "film-unrated", "locked-film", "song"]);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "keeps another profile, and the account without a profile, where they were",
    async () => {
      const { viewers, itemsKeptBy, keepOut } = await aPlaygroundWithProfiles();

      await keepOut("kid-face", "films");

      expect(await itemsKeptBy((db) => reachableByViewer(db, viewers.teenAsAProfile))).toHaveLength(
        6,
      );
      expect(
        await itemsKeptBy((db) => reachableByViewer(db, viewers.kidWithoutProfiles)),
      ).toStrictEqual(["cartoon", "episode-15", "song"]);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "keeps an administrator’s own profile out of a library too",
    async () => {
      const { viewers, itemsKeptBy, keepOut } = await aPlaygroundWithProfiles();

      await keepOut("admin-face", "music");

      expect(
        await itemsKeptBy((db) => reachableByViewer(db, viewers.adminAsAProfile)),
      ).not.toContain("song");
      expect(await itemsKeptBy((db) => reachableByViewer(db, viewers.admin))).toHaveLength(7);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "caps a profile below what its account may see",
    async () => {
      const { viewers, itemsKeptBy, cap } = await aPlaygroundWithProfiles();

      await cap("teen-face", "films", 12);

      expect(
        await itemsKeptBy((db) => reachableByViewer(db, viewers.teenAsAProfile)),
      ).toStrictEqual(["cartoon", "film-12", "locked-film", "song"]);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "never lets a profile past what its account may reach",
    async () => {
      const { viewers, itemsKeptBy, cap } = await aPlaygroundWithProfiles();

      await cap("kid-face", "films", 21, true);
      await cap("kid-face", "locked", 21, true);

      expect(await itemsKeptBy((db) => reachableByViewer(db, viewers.kid))).toStrictEqual([
        "cartoon",
        "episode-15",
        "song",
      ]);
    },
    STARTING_POSTGRES_MS,
  );
});
