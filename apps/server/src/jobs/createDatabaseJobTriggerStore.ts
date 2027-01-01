import { randomUUID } from "node:crypto";
import { and, asc, eq } from "drizzle-orm";
import { countAffected } from "@ValenceDatabase/countAffected";
import { jobTrigger } from "@ValenceServer/db/Schema";
import { ScheduleTriggerSchema } from "@ValenceServer/jobs/scheduleTrigger";
import type { AnyValenceDatabase } from "@ValenceServer/db/AnyValenceDatabase";
import type { JobTriggerStore } from "@ValenceServer/jobs/JobTriggerStore";

/**
 * Keeps job triggers in the database, so what an operator scheduled survives a restart rather than
 * living in the queue alone.
 *
 * @param db - The database to read and write.
 * @returns The trigger store.
 */
const createDatabaseJobTriggerStore = (db: AnyValenceDatabase): JobTriggerStore => ({
  list: async () => {
    const rows = await db.select().from(jobTrigger).orderBy(asc(jobTrigger.createdAt));

    return rows.flatMap((row) => {
      const parsed = ScheduleTriggerSchema.safeParse(row.trigger);

      return parsed.success ? [{ id: row.id, kind: row.kind, trigger: parsed.data }] : [];
    });
  },

  add: async (kind, trigger) => {
    const id = randomUUID();

    await db.insert(jobTrigger).values({ id, kind, trigger });

    return { id, kind, trigger };
  },

  remove: async (kind, triggerId) => {
    const removed = await db
      .delete(jobTrigger)
      .where(and(eq(jobTrigger.id, triggerId), eq(jobTrigger.kind, kind)));

    return countAffected(removed) > 0;
  },
});

export { createDatabaseJobTriggerStore };
