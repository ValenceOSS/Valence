import { eq, inArray } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { library, mediaItem } from "@ValenceServer/db/Schema";
import type { AnyValenceDatabase } from "@ValenceServer/db/AnyValenceDatabase";

/**
 * Whether a title is a film played straight from a source, kept in the hidden library streamed
 * films are kept in rather than in one of the server's own.
 *
 * @param db - The database the subquery is built against.
 * @returns The condition, over `media_item`.
 */
const isStreamedItem = (db: AnyValenceDatabase): SQL =>
  inArray(
    mediaItem.libraryId,
    db.select({ id: library.id }).from(library).where(eq(library.isStreamed, true)),
  );

export { isStreamedItem };
