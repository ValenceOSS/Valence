import { describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import {
  musicTrack,
  profileAgeCeiling,
  profileTitleException,
  viewerProfile,
} from "@ValenceServer/db/Schema";
import type { AnyValenceDatabase } from "@ValenceServer/db/AnyValenceDatabase";
import { withinTheCeiling } from "@ValenceServer/visibility/withinTheCeiling";
import { aVisibilityPlayground } from "@ValenceServer/visibility/aVisibilityPlayground";

const STARTING_POSTGRES_MS = 60_000;

/**
 * The visibility playground, with a profile for the teenager and the administrator, and a way to
 * cap any profile in it.
 *
 * @returns The playground, its viewers with their profiles, and what caps a profile.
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
    name: async (
      profileId: string,
      effect: "allow" | "deny",
      subject: { mediaItemId: string } | { seriesId: string },
    ) => {
      for (const db of reached) {
        await db.insert(profileTitleException).values({
          id: `${profileId}-${effect}-${JSON.stringify(subject)}`,
          profileId,
          effect,
          ...subject,
        });
      }
    },
    hideExplicitMusicFrom: async (profileId: string) => {
      for (const db of reached) {
        await db
          .update(musicTrack)
          .set({ isExplicit: true })
          .where(eq(musicTrack.mediaItemId, "song"));
        await db
          .update(viewerProfile)
          .set({ hidesExplicitMusic: true })
          .where(eq(viewerProfile.id, profileId));
      }
    },
  };
};

describe("the age ceiling, on a database", () => {
  it(
    "lets a deny win, an allow beat the ceiling, and refuses unrated things unless allowed them",
    async () => {
      const { viewers, itemsKeptBy } = await aVisibilityPlayground();

      expect(await itemsKeptBy((db) => withinTheCeiling(db, viewers.kid))).toStrictEqual([
        "cartoon",
        "episode-15",
        "locked-film",
        "song",
      ]);
      expect(await itemsKeptBy((db) => withinTheCeiling(db, viewers.teen))).toStrictEqual([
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
    "asks nothing of an administrator, a share guest or the server",
    async () => {
      const { viewers, itemsKeptBy } = await aVisibilityPlayground();

      for (const viewer of [viewers.admin, viewers.guest, viewers.server]) {
        expect(await itemsKeptBy((db) => withinTheCeiling(db, viewer))).toHaveLength(7);
      }
    },
    STARTING_POSTGRES_MS,
  );
});

describe("a profile’s age cap, on a database", () => {
  it(
    "caps a profile below what its account may see, unrated things included",
    async () => {
      const { viewers, itemsKeptBy, cap } = await aPlaygroundWithProfiles();

      await cap("teen-face", "films", 12);

      expect(await itemsKeptBy((db) => withinTheCeiling(db, viewers.teenAsAProfile))).toStrictEqual(
        ["cartoon", "film-12", "locked-film", "song"],
      );
      expect(await itemsKeptBy((db) => withinTheCeiling(db, viewers.teen))).toHaveLength(6);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "lets unrated things through a profile’s cap where it allows them",
    async () => {
      const { viewers, itemsKeptBy, cap } = await aPlaygroundWithProfiles();

      await cap("teen-face", "films", 12, true);

      expect(await itemsKeptBy((db) => withinTheCeiling(db, viewers.teenAsAProfile))).toContain(
        "film-unrated",
      );
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "never caps a song for being unrated, since nothing certificates music",
    async () => {
      const { viewers, itemsKeptBy, cap } = await aPlaygroundWithProfiles();

      await cap("teen-face", "music", 0);

      expect(await itemsKeptBy((db) => withinTheCeiling(db, viewers.teenAsAProfile))).toContain(
        "song",
      );
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "caps an administrator’s own profile too, and not the administrator without it",
    async () => {
      const { viewers, itemsKeptBy, cap } = await aPlaygroundWithProfiles();

      await cap("admin-face", "films", 12);

      expect(
        await itemsKeptBy((db) => withinTheCeiling(db, viewers.adminAsAProfile)),
      ).toStrictEqual(["cartoon", "film-12", "locked-film", "song"]);
      expect(await itemsKeptBy((db) => withinTheCeiling(db, viewers.admin))).toHaveLength(7);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "never lifts the account’s own cap, nor its exceptions’ refusals",
    async () => {
      const { viewers, itemsKeptBy, cap } = await aPlaygroundWithProfiles();

      await cap("kid-face", "films", 21, true);
      await cap("kid-face", "music", 21, true);

      expect(await itemsKeptBy((db) => withinTheCeiling(db, viewers.kid))).toStrictEqual([
        "cartoon",
        "episode-15",
        "locked-film",
        "song",
      ]);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "caps a profile even where its account’s exception would allow it",
    async () => {
      const { viewers, itemsKeptBy, cap } = await aPlaygroundWithProfiles();

      await cap("kid-face", "films", 12);

      expect(await itemsKeptBy((db) => withinTheCeiling(db, viewers.kid))).not.toContain(
        "episode-15",
      );
      expect(await itemsKeptBy((db) => withinTheCeiling(db, viewers.kidWithoutProfiles))).toContain(
        "episode-15",
      );
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "blocks a single title for one profile, whatever its cap allows",
    async () => {
      const { viewers, itemsKeptBy, name } = await aPlaygroundWithProfiles();

      await name("teen-face", "deny", { mediaItemId: "cartoon" });
      await name("teen-face", "deny", { seriesId: "show" });

      const kept = await itemsKeptBy((db) => withinTheCeiling(db, viewers.teenAsAProfile));

      expect(kept).not.toContain("cartoon");
      expect(kept).not.toContain("episode-15");
      expect(await itemsKeptBy((db) => withinTheCeiling(db, viewers.teen))).toContain("cartoon");
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "lets a single title past one profile’s cap, and never past its account’s",
    async () => {
      const { viewers, itemsKeptBy, cap, name } = await aPlaygroundWithProfiles();

      await cap("teen-face", "films", 7);
      await name("teen-face", "allow", { mediaItemId: "film-12" });

      expect(await itemsKeptBy((db) => withinTheCeiling(db, viewers.teenAsAProfile))).toContain(
        "film-12",
      );

      await name("kid-face", "allow", { mediaItemId: "film-12" });

      expect(await itemsKeptBy((db) => withinTheCeiling(db, viewers.kid))).not.toContain("film-12");
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "keeps explicit songs from a profile set to hide them, and only from it",
    async () => {
      const { viewers, itemsKeptBy, hideExplicitMusicFrom } = await aPlaygroundWithProfiles();

      await hideExplicitMusicFrom("teen-face");

      expect(await itemsKeptBy((db) => withinTheCeiling(db, viewers.teenAsAProfile))).not.toContain(
        "song",
      );
      expect(await itemsKeptBy((db) => withinTheCeiling(db, viewers.adminAsAProfile))).toContain(
        "song",
      );
    },
    STARTING_POSTGRES_MS,
  );
});
