import { sql } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { isFileThere } from "@ValenceServer/visibility/isFileThere";
import { isNotExcluded } from "@ValenceServer/visibility/isNotExcluded";

/**
 * Whether a library item is one viewers and jobs see: its file has not gone missing and it has not
 * been excluded.
 *
 * @returns The condition, on the item table.
 */
const isStillThere = (): SQL => sql`(${isFileThere()} and ${isNotExcluded()})`;

export { isStillThere };
