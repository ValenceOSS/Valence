import { and, eq, exists, isNull, sql } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { mediaItem, seasonSource } from "@ValenceServer/db/Schema";
import type { AnyValenceDatabase } from "@ValenceServer/db/AnyValenceDatabase";
import { isStillThere } from "@ValenceServer/visibility/isStillThere";

/**
 * Whether a season read from another catalogue entry still has a file in its library. What a season
 * is read from says what its files are, so it says nothing of a season with none.
 *
 * @param db - The database the condition is built for.
 * @returns The condition, on the season source table.
 */
const isSeasonHeld = (db: AnyValenceDatabase): SQL =>
  exists(
    db
      .select({ one: sql`1` })
      .from(mediaItem)
      .where(
        and(
          eq(mediaItem.seriesId, seasonSource.seriesId),
          eq(mediaItem.seasonNumber, seasonSource.seasonNumber),
          isNull(mediaItem.extraKind),
          isStillThere(),
        ),
      ),
  );

export { isSeasonHeld };
