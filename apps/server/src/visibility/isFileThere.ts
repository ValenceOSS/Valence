import { isNull } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { mediaItem } from "@ValenceServer/db/Schema";

/**
 * Whether a library item's file is still where the library found it, excluded or not, which is what
 * the admin area lists.
 *
 * @returns The condition, on the item table.
 */
const isFileThere = (): SQL => isNull(mediaItem.missingSince);

export { isFileThere };
