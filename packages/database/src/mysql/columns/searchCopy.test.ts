import { SQL, sql } from "drizzle-orm";
import { MySqlDialect, getTableConfig, mediumtext, mysqlTable } from "drizzle-orm/mysql-core";
import { describe, expect, it } from "vitest";
import { searchCopy } from "@ValenceDatabase/mysql/columns/searchCopy";

describe("searchCopy", () => {
  it("stores the copy, compared by a collation that reads past accents", () => {
    const table = mysqlTable("t", {
      title: mediumtext("title"),
      searchTitle: searchCopy("searchTitle", sql`lower(title)`),
    });
    const column = getTableConfig(table).columns.find((one) => one.name === "searchTitle");
    const generated = column?.generated;

    expect(column?.getSQLType()).toContain("collate utf8mb4_unicode_520_ci");
    expect(generated?.mode).toBe("stored");
    expect(
      generated?.as instanceof SQL ? new MySqlDialect().sqlToQuery(generated.as).sql : "",
    ).toBe("lower(title)");
  });
});
