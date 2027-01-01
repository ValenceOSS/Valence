import { sql } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { aMigratedDatabase } from "@ValenceServer/db/aMigratedDatabase";
import { library, series } from "@ValenceServer/db/Schema";
import { searchCopyOf } from "@ValenceServer/db/searchCopyOf";
import { searchFormsOf } from "@ValenceCore/functions/searchFormsOf";

describe("searchCopyOf", () => {
  it("holds the same two forms as for what was typed", async () => {
    const db = await aMigratedDatabase();
    const title = "…The  Spider-Man’s & Co. [One] \\ 😀 ¦ A\u1680B\ufeffC (Two)!";
    const typed = searchFormsOf(title);

    await db.insert(library).values({ id: "l", name: "Shows", kind: "shows", path: "/shows" });
    await db.insert(series).values({ id: "s", libraryId: "l", key: "k", title });

    const [row] = await db
      .select({
        kept: series.searchTitle,
        live: sql<string>`${searchCopyOf(sql`${series.title}`)}`,
        several: sql<string>`${searchCopyOf(sql`${series.title}`, sql`${series.externalId}`)}`,
      })
      .from(series);

    expect(typed).toEqual({
      parted: "the spider mans and co one 😀 a b c two",
      joined: "the spidermans and co one 😀 a b c two",
    });
    expect(row?.kept).toBe(`\ue000${typed.parted}\ue000${typed.joined}\ue000`);
    expect(row?.live).toBe(row?.kept);
    expect(row?.several).toContain(typed.parted);
  }, 60_000);
});
