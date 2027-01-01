import { describe, expect, it } from "vitest";
import { getTableColumns, SQL } from "drizzle-orm";
import { series } from "@ValenceServer/db/Schema";
import { setEverythingFrom } from "@ValenceServer/linking/catalogue/setEverythingFrom";

describe("setEverythingFrom", () => {
  it("changes every column but the key, and any the database works out, to what was just written", () => {
    const set = setEverythingFrom(series, ["id"]);
    const columns = Object.entries(getTableColumns(series))
      .filter(([, column]) => column.generated === undefined)
      .map(([name]) => name);

    expect(Object.keys(set).sort()).toEqual(columns.filter((name) => name !== "id").sort());
    expect(Object.keys(set)).not.toContain("searchTitle");
    expect(Object.values(set).every((value) => value instanceof SQL)).toBe(true);
  });

  it("leaves every column of the key as it is", () => {
    expect(Object.keys(setEverythingFrom(series, ["id", "libraryId"]))).not.toContain("libraryId");
  });
});
