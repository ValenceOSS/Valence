import { eq, sql } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { mediaItem } from "@ValenceServer/db/Schema";
import type { AnyValenceDatabase } from "@ValenceServer/db/AnyValenceDatabase";
import { qualified } from "@ValenceDatabase/qualified";

/**
 * The items that stand for their programme in a listing, one for each programme, the episode that
 * comes first in the order the listing is asked in, so a page of twenty is twenty programmes and
 * films rather than twenty files of which a season pack may be most. A film stands for itself, and
 * an episode matched to no series stands with the others of the same series title.
 *
 * It is a table to join the listing to by id, ranked in one pass over what the listing asks for,
 * rather than a condition every item is tested against, which a database may answer by comparing
 * each item with the whole ranking.
 *
 * @param db - The database.
 * @param filters - What the listing already asks of an item.
 * @param ordering - The order the listing is asked in.
 * @returns The ids of the items that stand in the listing.
 */
const firstOfEachShow = (
  db: AnyValenceDatabase,
  filters: SQL | undefined,
  ordering: readonly SQL[],
) => {
  const show = sql`coalesce(${qualified(mediaItem.seriesId)}, ${qualified(mediaItem.seriesTitle)}, ${qualified(mediaItem.id)})`;
  const ranked = db
    .select({
      id: sql<string>`${qualified(mediaItem.id)}`.as("ranked_id"),
      place:
        sql<number>`row_number() over (partition by ${show} order by ${sql.join([...ordering], sql`, `)})`.as(
          "place",
        ),
    })
    .from(mediaItem)
    .where(filters)
    .as("ranked");

  return db.select({ id: ranked.id }).from(ranked).where(eq(ranked.place, 1)).as("firsts");
};

export { firstOfEachShow };
