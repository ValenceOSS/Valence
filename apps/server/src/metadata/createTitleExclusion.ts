import { and, eq, inArray, isNotNull, isNull, or } from "drizzle-orm";
import { mediaItem } from "@ValenceServer/db/Schema";
import type { AnyValenceDatabase } from "@ValenceServer/db/AnyValenceDatabase";

/**
 * Excludes films, episodes and their files, and includes them again. An excluded item keeps its row
 * and its place in the library, but no job reads it, nothing plays it and only the admin's Media
 * shows it. A film's other versions and its extras go with it, and a programme's extras go once
 * every episode of it is excluded.
 *
 * @param db - The database.
 * @param now - The time now.
 * @returns The service.
 */
const createTitleExclusion = (db: AnyValenceDatabase, now: () => Date = () => new Date()) => {
  /**
   * Marks items as excluded or not, with everything that goes with them.
   *
   * @param mediaIds - The files chosen.
   * @param isExcluded - Whether they are to be excluded.
   * @returns The files chosen that are there to mark.
   */
  const mark = async (mediaIds: readonly string[], isExcluded: boolean): Promise<string[]> => {
    const chosen = await db
      .select({ id: mediaItem.id, seriesId: mediaItem.seriesId })
      .from(mediaItem)
      .where(or(inArray(mediaItem.id, [...mediaIds]), inArray(mediaItem.parentId, [...mediaIds])));

    if (chosen.length === 0) {
      return [];
    }

    const excludedAt = isExcluded ? now() : null;

    await db
      .update(mediaItem)
      .set({ excludedAt })
      .where(
        inArray(
          mediaItem.id,
          chosen.map((row) => row.id),
        ),
      );

    for (const seriesId of new Set(chosen.flatMap((row) => row.seriesId ?? []))) {
      const [left] = isExcluded
        ? await db
            .select({ id: mediaItem.id })
            .from(mediaItem)
            .where(
              and(
                eq(mediaItem.seriesId, seriesId),
                isNull(mediaItem.extraKind),
                isNull(mediaItem.excludedAt),
              ),
            )
            .limit(1)
        : [];

      if (left === undefined) {
        await db
          .update(mediaItem)
          .set({ excludedAt })
          .where(and(eq(mediaItem.seriesId, seriesId), isNotNull(mediaItem.extraKind)));
      }
    }

    return mediaIds.filter((id) => chosen.some((row) => row.id === id));
  };

  return {
    exclude: (mediaIds: readonly string[]) => mark(mediaIds, true),
    include: (mediaIds: readonly string[]) => mark(mediaIds, false),
  };
};

type TitleExclusion = ReturnType<typeof createTitleExclusion>;

export type { TitleExclusion };

export { createTitleExclusion };
