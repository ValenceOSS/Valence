import { randomUUID } from "node:crypto";
import { and, eq, isNull } from "drizzle-orm";
import { VideoChapterListSchema } from "@ValenceContracts/schemas/VideoChapter";
import { chooseVideoChapters } from "@ValenceServer/chapters/chooseVideoChapters";
import { KeptEditsSchema } from "@ValenceServer/chapters/KeptEditsSchema";
import { KeptFoundSchema } from "@ValenceServer/chapters/KeptFoundSchema";
import { isStillThere } from "@ValenceServer/visibility/isStillThere";
import { mediaItem, mediaSegment } from "@ValenceServer/db/Schema";
import type { AnyValenceDatabase } from "@ValenceServer/db/AnyValenceDatabase";
import { effectiveSegmentsOf } from "@ValenceServer/segments/effectiveSegmentsOf";
import { HeldSegmentSchema } from "@ValenceServer/segments/HeldSegment";
import type { HeldSegment } from "@ValenceServer/segments/HeldSegment";
import type { SegmentService } from "@ValenceServer/segments/SegmentService";

/**
 * Keeps every stretch of each item in the database, each by where it came from, so detection runs
 * once, a marker set by hand sits over what detection found, and every playback simply reads them.
 *
 * @param db - The database to read and write.
 * @param splitsAtScenes - Whether films and episodes without chapters are split at their scenes.
 * @returns The segment service.
 */
const createDatabaseSegmentService = (
  db: AnyValenceDatabase,
  splitsAtScenes: () => Promise<boolean> = () => Promise.resolve(false),
): SegmentService => {
  const held = async (mediaId: string): Promise<HeldSegment[]> => {
    const rows = await db.select().from(mediaSegment).where(eq(mediaSegment.mediaItemId, mediaId));

    return rows
      .map((row) =>
        HeldSegmentSchema.safeParse({
          kind: row.kind,
          startSeconds: row.startSeconds,
          endSeconds: row.endSeconds,
          source: row.source,
        }),
      )
      .filter((parsed) => parsed.success)
      .map((parsed) => parsed.data);
  };

  return {
    list: async (mediaId) => effectiveSegmentsOf(await held(mediaId)),

    held,

    replace: async (mediaId, segments) => {
      await db.transaction(async (transaction) => {
        await transaction.delete(mediaSegment).where(eq(mediaSegment.mediaItemId, mediaId));

        if (segments.length === 0) {
          return;
        }

        await transaction.insert(mediaSegment).values(
          segments.map((segment) => ({
            id: randomUUID(),
            mediaItemId: mediaId,
            kind: segment.kind,
            startSeconds: segment.startSeconds,
            endSeconds: segment.endSeconds,
            source: segment.source,
          })),
        );
      });
    },

    chapters: async (mediaId) => {
      const [row] = await db
        .select({
          chapters: mediaItem.chapters,
          foundChapters: mediaItem.foundChapters,
          chapterEdits: mediaItem.chapterEdits,
          durationSeconds: mediaItem.durationSeconds,
        })
        .from(mediaItem)
        .where(eq(mediaItem.id, mediaId));

      return row === undefined
        ? []
        : chooseVideoChapters(VideoChapterListSchema.catch([]).parse(row.chapters), {
            lastsSeconds: row.durationSeconds,
            edits: KeptEditsSchema.parse(row.chapterEdits),
            found: KeptFoundSchema.parse(row.foundChapters),
            splitsAtScenes: await splitsAtScenes(),
          });
    },

    seasonOf: async (mediaId) => {
      const [item] = await db
        .select({ seriesId: mediaItem.seriesId, seasonNumber: mediaItem.seasonNumber })
        .from(mediaItem)
        .where(eq(mediaItem.id, mediaId));

      if (item === undefined) {
        return [];
      }

      if (item.seriesId === null || item.seasonNumber === null) {
        return [mediaId];
      }

      const rows = await db
        .select({ id: mediaItem.id })
        .from(mediaItem)
        .where(
          and(
            eq(mediaItem.seriesId, item.seriesId),
            eq(mediaItem.seasonNumber, item.seasonNumber),
            isNull(mediaItem.extraKind),
            isStillThere(),
          ),
        );

      return [mediaId, ...rows.map((row) => row.id).filter((id) => id !== mediaId)];
    },
  };
};

export { createDatabaseSegmentService };
