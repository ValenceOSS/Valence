import { isNull } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { mediaItem } from "@ValenceServer/db/Schema";

/**
 * Whether an administrator has left an item in play, rather than excluded it from everything but
 * the admin area.
 *
 * @returns The condition, on the item table.
 */
const isNotExcluded = (): SQL => isNull(mediaItem.excludedAt);

export { isNotExcluded };
