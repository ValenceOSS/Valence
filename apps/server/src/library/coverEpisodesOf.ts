import { and, asc, inArray } from "drizzle-orm";
import { mediaItem } from "@ValenceServer/db/Schema";
import { nullsLast } from "@ValenceDatabase/nullsLast";
import { isStillThere } from "@ValenceServer/visibility/isStillThere";
import type { AnyValenceDatabase } from "@ValenceServer/db/AnyValenceDatabase";

/**
 * Finds an episode to stand for each programme's poster: the first, in broadcast order with any
 * unnumbered last, that has a poster of its own, or the first at all where none has, since a
 * programme's own poster is served through any of its episodes.
 *
 * @param db - The database.
 * @param seriesIds - The programmes.
 * @returns Each programme's standing episode, by programme; one with no episodes left is missing.
 */
const coverEpisodesOf = async (
  db: AnyValenceDatabase,
  seriesIds: readonly string[],
): Promise<Map<string, string>> => {
  if (seriesIds.length === 0) {
    return new Map();
  }

  const episodes = await db
    .select({ id: mediaItem.id, seriesId: mediaItem.seriesId, posterUrl: mediaItem.posterUrl })
    .from(mediaItem)
    .where(and(inArray(mediaItem.seriesId, [...new Set(seriesIds)]), isStillThere()))
    .orderBy(
      nullsLast(mediaItem.seasonNumber, "asc"),
      nullsLast(mediaItem.episodeNumber, "asc"),
      asc(mediaItem.id),
    );

  const covers = new Map<string, string>();

  for (const episode of episodes) {
    if (episode.seriesId !== null && episode.posterUrl !== null && !covers.has(episode.seriesId)) {
      covers.set(episode.seriesId, episode.id);
    }
  }

  for (const episode of episodes) {
    if (episode.seriesId !== null && !covers.has(episode.seriesId)) {
      covers.set(episode.seriesId, episode.id);
    }
  }

  return covers;
};

export { coverEpisodesOf };
