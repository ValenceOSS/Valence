import { randomUUID } from "node:crypto";
import { coverEpisodesOf } from "@ValenceServer/library/coverEpisodesOf";
import { and, desc, eq, isNotNull } from "drizzle-orm";
import { countAffected } from "@ValenceDatabase/countAffected";
import { upsert } from "@ValenceDatabase/upsert";
import type { AgeExceptionEntry } from "@ValenceServer/library/LibraryService";
import {
  mediaItem,
  profileAgeCeiling,
  profileLibraryBlock,
  profileTitleException,
  series,
} from "@ValenceServer/db/Schema";
import type { AnyValenceDatabase } from "@ValenceServer/db/AnyValenceDatabase";
import type { ProfileLimits } from "@ValenceServer/profiles/limits/ProfileLimits";

/**
 * What an account's owner has narrowed each profile to, kept in the database: the libraries a
 * profile may not reach, the age each library is capped at for it, and the single titles allowed
 * or denied it whatever that cap says.
 *
 * @param db - The database to read and write.
 * @returns The limits.
 */
const createDatabaseProfileLimits = (db: AnyValenceDatabase): ProfileLimits => ({
  refusedLibraries: async (profileId) =>
    (
      await db
        .select({ libraryId: profileLibraryBlock.libraryId })
        .from(profileLibraryBlock)
        .where(eq(profileLibraryBlock.profileId, profileId))
    ).map((row) => row.libraryId),

  ceilingsFor: (profileId) =>
    db
      .select({
        libraryId: profileAgeCeiling.libraryId,
        maximumAge: profileAgeCeiling.maximumAge,
        allowsUnrated: profileAgeCeiling.allowsUnrated,
      })
      .from(profileAgeCeiling)
      .where(eq(profileAgeCeiling.profileId, profileId)),

  refuseLibrary: async (profileId, libraryId) => {
    await db.transaction(async (tx) => {
      await tx
        .delete(profileLibraryBlock)
        .where(
          and(
            eq(profileLibraryBlock.profileId, profileId),
            eq(profileLibraryBlock.libraryId, libraryId),
          ),
        );
      await tx.insert(profileLibraryBlock).values({ profileId, libraryId, blockedAt: new Date() });
    });
  },

  allowLibrary: async (profileId, libraryId) => {
    await db
      .delete(profileLibraryBlock)
      .where(
        and(
          eq(profileLibraryBlock.profileId, profileId),
          eq(profileLibraryBlock.libraryId, libraryId),
        ),
      );
  },

  setCeiling: async (profileId, ceiling) => {
    await db.transaction(async (tx) => {
      await tx
        .delete(profileAgeCeiling)
        .where(
          and(
            eq(profileAgeCeiling.profileId, profileId),
            eq(profileAgeCeiling.libraryId, ceiling.libraryId),
          ),
        );
      await tx.insert(profileAgeCeiling).values({ profileId, ...ceiling, setAt: new Date() });
    });
  },

  clearCeiling: async (profileId, libraryId) => {
    await db
      .delete(profileAgeCeiling)
      .where(
        and(eq(profileAgeCeiling.profileId, profileId), eq(profileAgeCeiling.libraryId, libraryId)),
      );
  },

  titleExceptionsFor: async (profileId) => {
    const rows = await db
      .select({
        mediaItemId: profileTitleException.mediaItemId,
        seriesId: profileTitleException.seriesId,
        effect: profileTitleException.effect,
        itemTitle: mediaItem.title,
        seriesTitle: series.title,
      })
      .from(profileTitleException)
      .leftJoin(mediaItem, eq(mediaItem.id, profileTitleException.mediaItemId))
      .leftJoin(series, eq(series.id, profileTitleException.seriesId))
      .where(eq(profileTitleException.profileId, profileId))
      .orderBy(desc(profileTitleException.setAt));

    const covers = await coverEpisodesOf(
      db,
      rows.flatMap((row) => (row.seriesId === null ? [] : [row.seriesId])),
    );

    return rows.flatMap((row): AgeExceptionEntry[] => {
      const effect = row.effect === "deny" ? ("deny" as const) : ("allow" as const);

      if (row.mediaItemId !== null && row.itemTitle !== null) {
        return [
          {
            kind: "item" as const,
            subjectId: row.mediaItemId,
            title: row.itemTitle,
            effect,
            artworkMediaId: row.mediaItemId,
          },
        ];
      }

      if (row.seriesId !== null && row.seriesTitle !== null) {
        return [
          {
            kind: "series" as const,
            subjectId: row.seriesId,
            title: row.seriesTitle,
            effect,
            artworkMediaId: covers.get(row.seriesId) ?? null,
          },
        ];
      }

      return [];
    });
  },

  setTitleException: async (profileId, subject, effect) => {
    const exists =
      subject.kind === "item"
        ? (
            await db
              .select({ id: mediaItem.id })
              .from(mediaItem)
              .where(eq(mediaItem.id, subject.subjectId))
              .limit(1)
          ).length > 0
        : (
            await db
              .select({ id: series.id })
              .from(series)
              .where(eq(series.id, subject.subjectId))
              .limit(1)
          ).length > 0;

    if (!exists) {
      return false;
    }

    await upsert(db, profileTitleException, {
      values: [
        {
          id: randomUUID(),
          profileId,
          mediaItemId: subject.kind === "item" ? subject.subjectId : null,
          seriesId: subject.kind === "series" ? subject.subjectId : null,
          effect,
          setAt: new Date(),
        },
      ],
      target:
        subject.kind === "item"
          ? [profileTitleException.profileId, profileTitleException.mediaItemId]
          : [profileTitleException.profileId, profileTitleException.seriesId],
      set: { effect, setAt: new Date() },
      targetWhere:
        subject.kind === "item"
          ? isNotNull(profileTitleException.mediaItemId)
          : isNotNull(profileTitleException.seriesId),
    });

    return true;
  },

  clearTitleException: async (profileId, subject) => {
    const gone = await db
      .delete(profileTitleException)
      .where(
        and(
          eq(profileTitleException.profileId, profileId),
          subject.kind === "item"
            ? eq(profileTitleException.mediaItemId, subject.subjectId)
            : eq(profileTitleException.seriesId, subject.subjectId),
        ),
      );

    return countAffected(gone) > 0;
  },
});

export { createDatabaseProfileLimits };
