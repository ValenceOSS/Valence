import { and, inArray, notInArray } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { book, library } from "@ValenceServer/db/Schema";
import { bookHasSomethingStillThere } from "@ValenceServer/visibility/bookHasSomethingStillThere";
import { librariesVisibleToViewer } from "@ValenceServer/visibility/librariesVisibleToViewer";
import type { AnyValenceDatabase } from "@ValenceServer/db/AnyValenceDatabase";
import type { Viewer } from "@ValenceServer/visibility/Viewer";

/**
 * The condition that keeps a book out of sight of somebody who may not see it.
 *
 * A book has no age rating and cannot be hidden on its own, so what decides whether it can be seen
 * is its library: one the account was refused, or the profile hid, takes its books with it — the
 * same rule that keeps the library itself off the shelf. A library still locked to them keeps its
 * books until they unlock it. A guest is held to what was shared with
 * them before a request reaches here, and the server itself sees every library, since the one it
 * keeps from itself holds films played from sources and never a book. Nobody sees a book
 * whose every chapter has gone missing.
 *
 * @param db - The database.
 * @param viewer - Who is looking.
 * @returns The condition to add to a query of books, or nothing where every book is in sight.
 */
const booksVisibleToViewer = (db: AnyValenceDatabase, viewer: Viewer): SQL | undefined => {
  const visible = viewer.kind === "server" ? undefined : librariesVisibleToViewer(db, viewer);
  const locked = viewer.kind === "account" ? (viewer.lockedLibraries ?? []) : [];

  return and(
    bookHasSomethingStillThere(db),
    visible === undefined
      ? undefined
      : inArray(book.libraryId, db.select({ id: library.id }).from(library).where(visible)),
    locked.length === 0 ? undefined : notInArray(book.libraryId, [...locked]),
  );
};

export { booksVisibleToViewer };
