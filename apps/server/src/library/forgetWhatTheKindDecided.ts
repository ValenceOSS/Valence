import { and, eq, sql } from "drizzle-orm";
import { library, mediaItem, mediaOverride } from "@ValenceServer/db/Schema";
import { createClearableLibrary } from "@ValenceServer/library/createClearableLibrary";
import type { LibraryKind } from "@ValenceContracts/schemas/Library";
import type { AnyValenceDatabase } from "@ValenceServer/db/AnyValenceDatabase";

const PARTS_TO_EMPTY = ["artwork", "logos", "intros"] as const;

const PARTS_TO_REMAKE = ["previews", "scrubPreviews"] as const;

/**
 * Forgets what a library's old kind decided about its files, so the next scan matches and draws
 * them afresh. Each item keeps its row, and with it what everybody has watched of it.
 *
 * @param db - The database.
 * @param libraryId - The library whose kind has changed.
 * @param becomes - The kind it now is.
 * @returns The addresses of the pictures it no longer points at.
 */
const forgetWhatTheKindDecided = async (
  db: AnyValenceDatabase,
  libraryId: string,
  becomes: LibraryKind,
): Promise<string[]> => {
  const parts = createClearableLibrary(db);
  const pictures: string[] = [];

  for (const part of PARTS_TO_EMPTY) {
    pictures.push(...(await parts.empty(libraryId, part)));
  }

  for (const part of PARTS_TO_REMAKE) {
    await parts.forgetMade(libraryId, part);
  }

  await db
    .update(mediaItem)
    .set({ externalId: null, parentId: null, versionLabel: null })
    .where(eq(mediaItem.libraryId, libraryId));

  if (becomes === "movies" || becomes === "shows") {
    await db
      .delete(mediaOverride)
      .where(
        and(
          eq(mediaOverride.libraryId, libraryId),
          eq(mediaOverride.externalKind, becomes === "movies" ? "tv" : "movie"),
        ),
      );
  }

  await db
    .update(library)
    .set({ generation: sql`${library.generation} + 1` })
    .where(eq(library.id, libraryId));

  return pictures;
};

export { forgetWhatTheKindDecided };
