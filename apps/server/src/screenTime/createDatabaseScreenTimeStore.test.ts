import { describe, expect, it } from "vitest";
import { aMigratedDatabase } from "@ValenceServer/db/aMigratedDatabase";
import { user, viewerProfile } from "@ValenceServer/db/Schema";
import type { ScreenTimeRules } from "@ValenceContracts/schemas/ScreenTime";
import { createDatabaseScreenTimeStore } from "@ValenceServer/screenTime/createDatabaseScreenTimeStore";

const STARTING_POSTGRES_MS = 60_000;

const RULES: ScreenTimeRules = {
  weekdayMinutes: 60,
  weekendMinutes: 120,
  bedtime: { from: 1170, until: 420 },
  counts: "everything",
  whenTimeIsUp: "finish",
};

/**
 * A screen-time store over a fresh database holding one account and two profiles.
 *
 * @returns The store.
 */
const aStore = async () => {
  const db = await aMigratedDatabase();

  await db.insert(user).values({ id: "dan", name: "Dan", email: "dan@example.com" });
  await db.insert(viewerProfile).values([
    { id: "parent", userId: "dan", name: "Parent", colour: "red", isOwner: true },
    { id: "kid", userId: "dan", name: "Kid", colour: "red" },
  ]);

  return createDatabaseScreenTimeStore(db);
};

describe("createDatabaseScreenTimeStore", () => {
  it(
    "keeps a profile’s rules, changes them, and lets them go",
    async () => {
      const store = await aStore();

      await expect(store.rulesOf("kid")).resolves.toBeNull();

      await store.setRules("kid", RULES);
      await expect(store.rulesOf("kid")).resolves.toEqual({ rules: RULES, lateUntil: null });

      await store.setRules("kid", { ...RULES, bedtime: null, counts: "video" });
      await expect(store.rulesOf("kid")).resolves.toEqual({
        rules: { ...RULES, bedtime: null, counts: "video" },
        lateUntil: null,
      });

      await store.setRules("kid", null);
      await expect(store.rulesOf("kid")).resolves.toBeNull();
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "lists only the profiles whose rules limit something",
    async () => {
      const store = await aStore();

      await store.setRules("kid", RULES);
      await store.setRules("parent", {
        ...RULES,
        weekdayMinutes: null,
        weekendMinutes: null,
        bedtime: null,
      });

      expect([...(await store.ruled()).keys()]).toEqual(["kid"]);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "adds each kind of use and any time given to a day, and reads a day with none as nought",
    async () => {
      const store = await aStore();

      await store.addUse("kid", "2026-12-15", "video", 30);
      await store.addUse("kid", "2026-12-15", "video", 5);
      await store.addUse("kid", "2026-12-15", "music", 12);
      await store.addExtra("kid", "2026-12-15", 900);
      await store.addUse("kid", "2026-12-16", "reading", 7);
      await store.addUse("parent", "2026-12-15", "video", 99);

      await expect(
        store.daysOf("kid", ["2026-12-14", "2026-12-15", "2026-12-16"]),
      ).resolves.toEqual([
        {
          day: "2026-12-14",
          videoSeconds: 0,
          musicSeconds: 0,
          booksSeconds: 0,
          readingSeconds: 0,
          extraSeconds: 0,
        },
        {
          day: "2026-12-15",
          videoSeconds: 35,
          musicSeconds: 12,
          booksSeconds: 0,
          readingSeconds: 0,
          extraSeconds: 900,
        },
        {
          day: "2026-12-16",
          videoSeconds: 0,
          musicSeconds: 0,
          booksSeconds: 0,
          readingSeconds: 7,
          extraSeconds: 0,
        },
      ]);
      await expect(store.daysOf("kid", [])).resolves.toEqual([]);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "puts bedtime off for a profile with rules, keeping it through a change to them",
    async () => {
      const store = await aStore();
      const until = new Date("2026-12-15T20:15:00.000Z");

      await store.setRules("kid", RULES);
      await store.putOffBedtime("kid", until);
      await store.setRules("kid", { ...RULES, weekdayMinutes: 90 });

      expect((await store.rulesOf("kid"))?.lateUntil).toEqual(until);
    },
    STARTING_POSTGRES_MS,
  );
});
