import { describe, expect, it } from "vitest";
import { aJellyfinFilm } from "@ValenceServer/jellyfin/testing/aJellyfinFilm";
import { keptHomeRows } from "@ValenceServer/home/keptHomeRows";

const ANIME = "7c1d1a52-3c6e-4f0b-9d55-1b2f4a7e9c01";

const aRow = (rowId: string, genres: string[][]) => ({
  pluginId: "trending",
  pluginName: "Trending",
  rowId,
  title: rowId,
  items: genres.map((one, at) =>
    aJellyfinFilm({
      id: `${String(at)}0000000-0000-4000-8000-${rowId.padEnd(12, "0")}`,
      genres: one,
    }),
  ),
});

describe("keptHomeRows", () => {
  it("takes out what is left off and drops a row left with nothing", () => {
    const rows = [aRow("aaaa", [["Drama"], ["Animation"]]), aRow("bbbb", [["Animation"]])];

    expect(
      keptHomeRows(rows, {
        leftOutLibraryIds: [],
        leftOutGenres: ["Animation"],
        leftOutSections: [],
      }).map((row) => [row.rowId, row.items.map((item) => item.genres)]),
    ).toEqual([["aaaa", [["Drama"]]]]);
  });

  it("keeps every row as it is for a profile that leaves nothing off", () => {
    const rows = [aRow("bbbb", [["Animation"]])];

    expect(keptHomeRows(rows, undefined)).toEqual(rows);
    expect(
      keptHomeRows(rows, { leftOutLibraryIds: [ANIME], leftOutGenres: [], leftOutSections: [] }),
    ).toEqual(rows);
  });
});
