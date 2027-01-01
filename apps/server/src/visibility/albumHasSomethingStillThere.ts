import { and, eq, exists, sql } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { mediaItem, musicAlbum, musicTrack } from "@ValenceServer/db/Schema";
import type { AnyValenceDatabase } from "@ValenceServer/db/AnyValenceDatabase";
import { isStillThere } from "@ValenceServer/visibility/isStillThere";

/**
 * Whether an album still has a track in its library, since one whose every track has gone missing
 * is kept a while for what listeners have of it but is no longer held.
 *
 * @param db - The database the condition is built for.
 * @param holds - Which items count, where an excluded one should too.
 * @returns The condition, on the album table.
 */
const albumHasSomethingStillThere = (
  db: AnyValenceDatabase,
  holds: () => SQL = isStillThere,
): SQL =>
  exists(
    db
      .select({ one: sql`1` })
      .from(musicTrack)
      .innerJoin(mediaItem, eq(mediaItem.id, musicTrack.mediaItemId))
      .where(and(eq(musicTrack.albumId, musicAlbum.id), holds())),
  );

export { albumHasSomethingStillThere };
