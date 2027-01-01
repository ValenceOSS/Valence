import { and, eq, notExists, sql } from "drizzle-orm";
import { insertUnlessPresent } from "@ValenceDatabase/insertUnlessPresent";
import { AGE_RATED_LIBRARY_KINDS } from "@ValenceContracts/constants/AGE_RATED_LIBRARY_KINDS";
import { KIDS_HIGHEST_AGE } from "@ValenceContracts/constants/KIDS_HIGHEST_AGE";
import {
  library,
  libraryBlock,
  profileAgeCeiling,
  profileLibraryBlock,
  viewerProfile,
} from "@ValenceServer/db/Schema";
import type { AnyValenceDatabase } from "@ValenceServer/db/AnyValenceDatabase";

/**
 * Holds every child profile that can reach a library, just made, just opened to its account or just
 * turned into another kind, to what a child profile is held to in the libraries it had already: no
 * book or audiobook library until the owner allows one, and films and shows up to the kids' highest
 * age with nothing unrated. A limit the owner already set on it stays as it is.
 *
 * @param db - The database.
 * @param libraryId - The library.
 * @param accountId - The one account it was opened to, or nothing where it reached every account.
 */
const keepKidsFromLibrary = async (
  db: AnyValenceDatabase,
  libraryId: string,
  accountId: string | null = null,
): Promise<void> => {
  const [shelf] = await db
    .select({ kind: library.kind })
    .from(library)
    .where(eq(library.id, libraryId))
    .limit(1);

  if (shelf === undefined) {
    return;
  }

  const isBooks = shelf.kind === "books" || shelf.kind === "audiobooks";

  if (!isBooks && !AGE_RATED_LIBRARY_KINDS.some((kind) => kind === shelf.kind)) {
    return;
  }

  const kids = await db
    .select({ id: viewerProfile.id })
    .from(viewerProfile)
    .where(
      and(
        eq(viewerProfile.isKids, true),
        accountId === null ? undefined : eq(viewerProfile.userId, accountId),
        notExists(
          db
            .select({ one: sql`1` })
            .from(libraryBlock)
            .where(
              and(
                eq(libraryBlock.userId, viewerProfile.userId),
                eq(libraryBlock.libraryId, libraryId),
              ),
            ),
        ),
      ),
    );

  if (kids.length === 0) {
    return;
  }

  const at = new Date();

  if (isBooks) {
    await insertUnlessPresent(db, profileLibraryBlock, {
      values: kids.map((kid) => ({ profileId: kid.id, libraryId, blockedAt: at })),
      target: [profileLibraryBlock.profileId, profileLibraryBlock.libraryId],
    });

    return;
  }

  await insertUnlessPresent(db, profileAgeCeiling, {
    values: kids.map((kid) => ({
      profileId: kid.id,
      libraryId,
      maximumAge: KIDS_HIGHEST_AGE,
      allowsUnrated: false,
      setAt: at,
    })),
    target: [profileAgeCeiling.profileId, profileAgeCeiling.libraryId],
  });
};

export { keepKidsFromLibrary };
