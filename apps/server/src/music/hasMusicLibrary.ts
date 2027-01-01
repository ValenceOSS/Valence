import { eq } from "drizzle-orm";
import { library } from "@ValenceServer/db/Schema";
import type { AnyValenceDatabase } from "@ValenceServer/db/AnyValenceDatabase";

/**
 * Whether this server has a music library.
 *
 * @param db - The database.
 * @returns True where at least one library holds music.
 */
const hasMusicLibrary = async (db: AnyValenceDatabase): Promise<boolean> =>
  (await db.select({ id: library.id }).from(library).where(eq(library.kind, "music")).limit(1))
    .length > 0;

export { hasMusicLibrary };
