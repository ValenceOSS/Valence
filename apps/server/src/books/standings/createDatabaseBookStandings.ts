import { and, desc, eq } from "drizzle-orm";
import { upsert } from "@ValenceDatabase/upsert";
import { bookStanding } from "@ValenceServer/db/Schema";
import { BookStandingStatusSchema } from "@ValenceContracts/schemas/BookStanding";
import type { BookStanding } from "@ValenceContracts/schemas/BookStanding";
import type { AnyValenceDatabase } from "@ValenceServer/db/AnyValenceDatabase";
import type { BookStandingStore } from "@ValenceServer/books/standings/BookStandingStore";

/**
 * Where each profile has left its books, kept in the database: finished, put aside for later with
 * why and how far in, or only taken out of the rows of what it is partway through. One profile's
 * standing is its own, and a book with none is read as it always was, by its progress.
 *
 * @param db - The database.
 * @returns The store.
 */
const createDatabaseBookStandings = (db: AnyValenceDatabase): BookStandingStore => ({
  list: async (profileId) => {
    const rows = await db
      .select()
      .from(bookStanding)
      .where(eq(bookStanding.profileId, profileId))
      .orderBy(desc(bookStanding.updatedAt));

    return rows.flatMap((row): BookStanding[] => {
      const status = BookStandingStatusSchema.safeParse(row.status);

      return status.success
        ? [
            {
              bookId: row.bookId,
              status: status.data,
              note: row.note,
              droppedAt: row.droppedAt,
              updatedAt: row.updatedAt.toISOString(),
            },
          ]
        : [];
    });
  },

  save: async (profileId, bookId, { status, note, droppedAt }) => {
    const updatedAt = new Date();
    const set = { status, note, droppedAt, updatedAt };

    await upsert(db, bookStanding, {
      values: [{ profileId, bookId, ...set }],
      target: [bookStanding.profileId, bookStanding.bookId],
      set,
    });

    return { bookId, status, note, droppedAt, updatedAt: updatedAt.toISOString() };
  },

  forget: async (profileId, bookId) => {
    await db
      .delete(bookStanding)
      .where(and(eq(bookStanding.profileId, profileId), eq(bookStanding.bookId, bookId)));
  },
});

export { createDatabaseBookStandings };
