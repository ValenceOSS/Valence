import { and, eq, exists, sql } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { mediaItem, series } from "@ValenceServer/db/Schema";
import type { AnyValenceDatabase } from "@ValenceServer/db/AnyValenceDatabase";
import { isStillThere } from "@ValenceServer/visibility/isStillThere";

/**
 * Whether a programme still has a file in its library, since one whose every episode has gone
 * missing is kept a while for what viewers have of it but is no longer held.
 *
 * @param db - The database the condition is built for.
 * @param holds - Which items count, where an excluded one should too.
 * @returns The condition, on the programme table.
 */
const hasSomethingStillThere = (db: AnyValenceDatabase, holds: () => SQL = isStillThere): SQL =>
  exists(
    db
      .select({ one: sql`1` })
      .from(mediaItem)
      .where(and(eq(mediaItem.seriesId, series.id), holds())),
  );

export { hasSomethingStillThere };
