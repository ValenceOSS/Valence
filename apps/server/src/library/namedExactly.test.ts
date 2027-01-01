import { beforeAll, describe, expect, it } from "vitest";
import { aMigratedDatabase } from "@ValenceServer/db/aMigratedDatabase";
import { library, series } from "@ValenceServer/db/Schema";
import { namedExactly } from "@ValenceServer/library/namedExactly";
import type { AnyValenceDatabase } from "@ValenceServer/db/AnyValenceDatabase";

let db: AnyValenceDatabase;

beforeAll(async () => {
  db = await aMigratedDatabase();
  await db.insert(library).values({ id: "shows", name: "Shows", kind: "shows", path: "/shows" });
  await db.insert(series).values(
    ["S.W.A.T.", "Swat 2", "?", "What?"].map((title, at) => ({
      id: `s${at}`,
      libraryId: "shows",
      key: `${at}`,
      title,
    })),
  );
}, 60_000);

describe("namedExactly", () => {
  it.each([
    ["swat", ["S.W.A.T."]],
    ["s w a t", ["S.W.A.T."]],
    ["?", ["?"]],
    ["swa", []],
  ])('finds only what is called "%s"', async (typed, expected) => {
    const found = await db
      .select({ name: series.title })
      .from(series)
      .where(namedExactly(typed, { copy: series.searchTitle, shown: series.title }));

    expect(found.map((row) => row.name)).toEqual(expected);
  });
});
