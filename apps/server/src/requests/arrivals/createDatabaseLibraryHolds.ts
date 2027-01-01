import { albumHasSomethingStillThere } from "@ValenceServer/visibility/albumHasSomethingStillThere";
import { isFileThere } from "@ValenceServer/visibility/isFileThere";
import { hasSomethingStillThere } from "@ValenceServer/visibility/hasSomethingStillThere";
import { and, inArray } from "drizzle-orm";
import { mediaItem, musicAlbum, series } from "@ValenceServer/db/Schema";
import type { AnyValenceDatabase } from "@ValenceServer/db/AnyValenceDatabase";
import type { HeldKind } from "@ValenceServer/requests/arrivals/HeldKind";

/**
 * Which of some films, series or albums the libraries still hold, by the ids requests arrived as.
 * A film whose file has gone missing, or a series or album whose every file has, is no longer held.
 *
 * @param db - The database.
 * @returns How to ask.
 */
const createDatabaseLibraryHolds =
  (db: AnyValenceDatabase) =>
  async (kind: HeldKind, mediaIds: readonly string[]): Promise<ReadonlySet<string>> => {
    if (mediaIds.length === 0) {
      return new Set();
    }

    const wanted = [...new Set(mediaIds)];
    const rows =
      kind === "film"
        ? await db
            .select({ id: mediaItem.id })
            .from(mediaItem)
            .where(and(inArray(mediaItem.id, wanted), isFileThere()))
        : kind === "series"
          ? await db
              .select({ id: series.id })
              .from(series)
              .where(and(inArray(series.id, wanted), hasSomethingStillThere(db, isFileThere)))
          : await db
              .select({ id: musicAlbum.id })
              .from(musicAlbum)
              .where(
                and(inArray(musicAlbum.id, wanted), albumHasSomethingStillThere(db, isFileThere)),
              );

    return new Set(rows.map((row) => row.id));
  };

export { createDatabaseLibraryHolds };
