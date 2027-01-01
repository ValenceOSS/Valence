import { and, eq, ne, notExists, notInArray, sql } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { library, linkedServer, mediaItem } from "@ValenceServer/db/Schema";
import type { AnyValenceDatabase } from "@ValenceServer/db/AnyValenceDatabase";

/**
 * Leaves out what comes from a server this one is no longer linked with — unlinked by either side,
 * or refused. Its libraries and titles are kept rather than deleted, so what people here watched,
 * rated and kept of them comes back if the two link again; until then nobody is shown them.
 *
 * @param db - The database the subquery is built against.
 * @param of - Whether the rows being narrowed are libraries or titles.
 * @returns The condition.
 */
const fromLinkedServersOnly = (db: AnyValenceDatabase, of: "library" | "item"): SQL =>
  of === "library"
    ? notExists(
        db
          .select({ one: sql`1` })
          .from(linkedServer)
          .where(
            and(eq(linkedServer.id, library.linkedServerId), ne(linkedServer.state, "linked")),
          ),
      )
    : notInArray(
        mediaItem.libraryId,
        db
          .select({ id: library.id })
          .from(library)
          .innerJoin(linkedServer, eq(linkedServer.id, library.linkedServerId))
          .where(ne(linkedServer.state, "linked")),
      );

export { fromLinkedServersOnly };
