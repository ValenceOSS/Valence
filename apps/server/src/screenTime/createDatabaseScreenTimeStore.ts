import { and, eq, inArray, isNotNull, or, sql } from "drizzle-orm";
import { profileScreenTime, screenTimeDay } from "@ValenceServer/db/Schema";
import { upsert } from "@ValenceDatabase/upsert";
import { incoming } from "@ValenceDatabase/incoming";
import type { AnyValenceDatabase } from "@ValenceServer/db/AnyValenceDatabase";
import type { ScreenTimeKind } from "@ValenceContracts/schemas/ScreenTime";
import { emptyDay } from "@ValenceServer/screenTime/emptyDay";
import { SECONDS_COLUMN_OF } from "@ValenceServer/screenTime/SECONDS_COLUMN_OF";
import type { HeldRules, ScreenTimeStore } from "@ValenceServer/screenTime/ScreenTimeStore";

type RulesRow = typeof profileScreenTime.$inferSelect;

/**
 * Reads a row of rules as the owner set them.
 *
 * @param row - The row.
 * @returns The rules, and how long bedtime is put off for.
 */
const heldOf = (row: RulesRow): HeldRules => ({
  rules: {
    weekdayMinutes: row.weekdayMinutes,
    weekendMinutes: row.weekendMinutes,
    bedtime:
      row.bedtimeFrom === null || row.bedtimeUntil === null
        ? null
        : { from: row.bedtimeFrom, until: row.bedtimeUntil },
    counts: row.counts,
    whenTimeIsUp: row.whenTimeIsUp,
  },
  lateUntil: row.lateUntil,
});

/**
 * Each profile's screen-time rules and what it played each day, kept in the database.
 *
 * @param db - The database to read and write.
 * @returns The store.
 */
const createDatabaseScreenTimeStore = (db: AnyValenceDatabase): ScreenTimeStore => {
  const addTo = async (
    profileId: string,
    day: string,
    column: (typeof SECONDS_COLUMN_OF)[ScreenTimeKind] | "extraSeconds",
    seconds: number,
  ) => {
    await upsert(db, screenTimeDay, {
      values: [{ ...emptyDay(day), profileId, [column]: seconds }],
      target: [screenTimeDay.profileId, screenTimeDay.day],
      set: { [column]: sql`${screenTimeDay[column]} + ${incoming(screenTimeDay[column])}` },
    });
  };

  return {
    rulesOf: async (profileId) => {
      const [row] = await db
        .select()
        .from(profileScreenTime)
        .where(eq(profileScreenTime.profileId, profileId))
        .limit(1);

      return row === undefined ? null : heldOf(row);
    },

    ruled: async () =>
      new Map(
        (
          await db
            .select()
            .from(profileScreenTime)
            .where(
              or(
                isNotNull(profileScreenTime.weekdayMinutes),
                isNotNull(profileScreenTime.weekendMinutes),
                isNotNull(profileScreenTime.bedtimeFrom),
              ),
            )
        ).map((row) => [row.profileId, heldOf(row)]),
      ),

    setRules: async (profileId, rules) => {
      if (rules === null) {
        await db.delete(profileScreenTime).where(eq(profileScreenTime.profileId, profileId));

        return;
      }

      const values = {
        weekdayMinutes: rules.weekdayMinutes,
        weekendMinutes: rules.weekendMinutes,
        bedtimeFrom: rules.bedtime?.from ?? null,
        bedtimeUntil: rules.bedtime?.until ?? null,
        counts: rules.counts,
        whenTimeIsUp: rules.whenTimeIsUp,
        setAt: new Date(),
      };

      await upsert(db, profileScreenTime, {
        values: [{ profileId, ...values }],
        target: profileScreenTime.profileId,
        set: values,
      });
    },

    putOffBedtime: async (profileId, until) => {
      await db
        .update(profileScreenTime)
        .set({ lateUntil: until })
        .where(eq(profileScreenTime.profileId, profileId));
    },

    daysOf: async (profileId, days) => {
      if (days.length === 0) {
        return [];
      }

      const rows = await db
        .select({
          day: screenTimeDay.day,
          videoSeconds: screenTimeDay.videoSeconds,
          musicSeconds: screenTimeDay.musicSeconds,
          booksSeconds: screenTimeDay.booksSeconds,
          readingSeconds: screenTimeDay.readingSeconds,
          extraSeconds: screenTimeDay.extraSeconds,
        })
        .from(screenTimeDay)
        .where(and(eq(screenTimeDay.profileId, profileId), inArray(screenTimeDay.day, [...days])));

      return days.map((day) => rows.find((row) => row.day === day) ?? emptyDay(day));
    },

    addUse: (profileId, day, kind, seconds) =>
      addTo(profileId, day, SECONDS_COLUMN_OF[kind], seconds),

    addExtra: (profileId, day, seconds) => addTo(profileId, day, "extraSeconds", seconds),
  };
};

export { createDatabaseScreenTimeStore };
