import { and, eq, isNull } from "drizzle-orm";
import { library, mediaItem, seasonSource, series } from "@ValenceServer/db/Schema";
import { heldOnThisServer } from "@ValenceServer/visibility/heldOnThisServer";
import { isFileThere } from "@ValenceServer/visibility/isFileThere";
import type { AnyValenceDatabase } from "@ValenceServer/db/AnyValenceDatabase";
import type { HeldSeasonMatch } from "@ValenceServer/requests/seasonMatches/HeldSeasonMatch";

/**
 * Reads every season somebody matched to another show that still has files here, with those files.
 *
 * @param db - The database.
 * @returns How to read them, each with the catalogue id of the show it is a season of.
 */
const createDatabaseHeldSeasonMatches =
  (db: AnyValenceDatabase) => async (): Promise<HeldSeasonMatch[]> => {
    const rows = await db
      .select({
        seriesId: series.id,
        showId: series.externalId,
        season: seasonSource.seasonNumber,
        setAt: seasonSource.setAt,
        mediaId: mediaItem.id,
        path: mediaItem.path,
        episode: mediaItem.episodeNumber,
      })
      .from(seasonSource)
      .innerJoin(series, eq(series.id, seasonSource.seriesId))
      .innerJoin(library, eq(library.id, series.libraryId))
      .innerJoin(
        mediaItem,
        and(
          eq(mediaItem.seriesId, seasonSource.seriesId),
          eq(mediaItem.seasonNumber, seasonSource.seasonNumber),
        ),
      )
      .where(and(heldOnThisServer(), isNull(mediaItem.extraKind), isFileThere()));
    const matches = new Map<string, HeldSeasonMatch>();

    for (const { seriesId, showId, season, setAt, ...file } of rows) {
      if (showId === null) {
        continue;
      }

      const key = `${seriesId}:${season.toString()}`;
      const match = matches.get(key) ?? { showId, season, setAt, files: [] };

      match.files.push(file);
      matches.set(key, match);
    }

    return [...matches.values()];
  };

export { createDatabaseHeldSeasonMatches };
