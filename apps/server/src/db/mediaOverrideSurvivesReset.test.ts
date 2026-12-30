import { getTableConfig } from "drizzle-orm/pg-core";
import { describe, expect, it } from "vitest";
import { mediaItem, mediaOverride } from "@ValenceServer/db/postgres/Schema";

describe("a correction, which a reset must not destroy", () => {
  it("does not hang off the rows that a reset deletes", () => {
    const pointsAtItems = getTableConfig(mediaOverride).foreignKeys.some(
      (key) => key.reference().foreignTable === mediaItem,
    );

    expect(pointsAtItems).toBe(false);
  });

  it("is one correction per file, so a second one replaces the first", () => {
    const unique = getTableConfig(mediaOverride)
      .indexes.filter((index) => index.config.unique)
      .map((index) => index.config.columns.map((column) => ("name" in column ? column.name : "")));

    expect(unique).toContainEqual(["libraryId", "path"]);
  });
});
