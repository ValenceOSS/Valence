import { beforeAll, describe, expect, it } from "vitest";
import { aMigratedDatabase } from "@ValenceServer/db/aMigratedDatabase";
import { library, series } from "@ValenceServer/db/Schema";
import { answersSearch } from "@ValenceServer/library/answersSearch";
import type { AnyValenceDatabase } from "@ValenceServer/db/AnyValenceDatabase";

const NAMES = [
  "Mr. Example",
  "The A-Something",
  "The B‐Something",
  "Ocean’s Eleven",
  "Spider-Man: Homecoming",
  "S.W.A.T.",
  "Law & Order",
  "Amélie",
  "Røyksopp Æon Straße",
  "進撃の巨人",
  "ガンダム",
  "What?",
  "100% [Wolf] \\ C^2",
  "The Art",
  "R&B",
  "Salt ＆ Pepper",
  "ℂity ᴬlpha",
  "שָׁלוֹם",
  "سَلَام",
  "Cafe\u0301 Example",
];

let db: AnyValenceDatabase;

beforeAll(async () => {
  db = await aMigratedDatabase();
  await db.insert(library).values({ id: "shows", name: "Shows", kind: "shows", path: "/shows" });
  await db
    .insert(series)
    .values(NAMES.map((title, at) => ({ id: `s${at}`, libraryId: "shows", key: `${at}`, title })));
}, 60_000);

describe("answersSearch", () => {
  it.each([
    ["mr example", ["Mr. Example"]],
    ["MR. EXAMPLE", ["Mr. Example"]],
    ["a something", ["The A-Something"]],
    ["a-something", ["The A-Something"]],
    ["b-something", ["The B‐Something"]],
    ["oceans eleven", ["Ocean’s Eleven"]],
    ["ocean's eleven", ["Ocean’s Eleven"]],
    ["spiderman homecoming", ["Spider-Man: Homecoming"]],
    ["spider man", ["Spider-Man: Homecoming"]],
    ["swat", ["S.W.A.T."]],
    ["s.w.a", ["S.W.A.T."]],
    ["law and order", ["Law & Order"]],
    ["law & order", ["Law & Order"]],
    ["amelie", ["Amélie"]],
    ["AMÉLIE", ["Amélie"]],
    ["Ame\u0301lie", ["Amélie"]],
    ["royksopp aeon strasse", ["Røyksopp Æon Straße"]],
    ["røyksopp æon straße", ["Røyksopp Æon Straße"]],
    ["進撃", ["進撃の巨人"]],
    ["ガンダム", ["ガンダム"]],
    ["?", ["What?"]],
    ["%", ["100% [Wolf] \\ C^2"]],
    ["100 wolf c 2", ["100% [Wolf] \\ C^2"]],
    ["r and b", ["R&B"]],
    ["salt and pepper", ["Salt ＆ Pepper"]],
    ["&", ["Law & Order", "R&B"]],
    ["city alpha", ["ℂity ᴬlpha"]],
    ["שלום", ["שָׁלוֹם"]],
    ["שָׁלוֹם", ["שָׁלוֹם"]],
    ["سلام", ["سَلَام"]],
    ["سَلَام", ["سَلَام"]],
    ["cafe example", ["Cafe\u0301 Example"]],
    ["heart", []],
    ["nobody", []],
  ])('finds what "%s" names', async (typed, expected) => {
    const found = await db
      .select({ name: series.title })
      .from(series)
      .where(answersSearch(typed, { copies: [series.searchTitle], shown: [series.title] }));

    expect(found.map((row) => row.name).sort()).toEqual([...expected].sort());
  });

  it("reads a long name and a long search", async () => {
    const long = `${"A sentence that goes on. ".repeat(100)}`;

    await expect(
      db
        .select({ id: series.id })
        .from(series)
        .where(answersSearch(long, { copies: [series.searchTitle], shown: [series.title] })),
    ).resolves.toEqual([]);
  });
});
