import { sql } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { aMigratedDatabase } from "#dialect/aMigratedDatabase";
import { library, series } from "#dialect/Schema";
import { namesWithin } from "#dialect/namesWithin";

describe("namesWithin", () => {
  it("reads every name in a list, each kept apart from the next", async () => {
    const db = await aMigratedDatabase();
    const people = JSON.stringify([{ name: "Amy Adams" }, { name: "Zoë B." }]);
    const list = sql`cast(${people} as char character set utf8mb4)`;

    await db.insert(library).values({ id: "l", name: "Shows", kind: "shows", path: "/shows" });
    await db.insert(series).values({ id: "s", libraryId: "l", key: "k", title: "Show" });

    const [row] = await db
      .select({
        names: sql<string>`${namesWithin(list)}`,
        none: sql<string | null>`${namesWithin(sql`null`)}`,
      })
      .from(series);

    expect(row).toEqual({ names: '["Amy Adams\ue000Zoë B."]', none: null });
  }, 60_000);
});
