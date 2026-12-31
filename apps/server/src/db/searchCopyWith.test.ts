import { sql } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { PgDialect } from "drizzle-orm/pg-core";
import { describe, expect, it } from "vitest";
import { searchCopyWith } from "@ValenceServer/db/searchCopyWith";

/**
 * Writes the copy of some text with stand-ins for what each database writes its own way.
 *
 * @param texts - The text.
 * @returns The query.
 */
const written = (...texts: SQL[]) =>
  new PgDialect().sqlToQuery(
    searchCopyWith(texts, {
      joined: (parts) => sql`join(${sql.join([...parts], sql`, `)})`,
      replaced: (text, _pattern, by) => sql`swap(${text}, ${sql.raw(`'${by}'`)})`,
      withoutAccents: (text) => sql`plain(${text})`,
    }),
  );

describe("searchCopyWith", () => {
  it("writes everything out, since a generated column takes no parameters", () => {
    const copy = written(sql`title`);

    expect(copy.params).toEqual([]);
    expect(copy.sql).toMatch(
      /^join\('\ue000', trim\(.*lower\(title\).*\), '\ue000', trim\(.*\), '\ue000'\)$/,
    );
  });

  it("keeps several texts apart, and reads a missing one as empty", () => {
    expect(written(sql`a`, sql`b`).sql).toContain(
      "lower(join(coalesce(a, ''), '\ue000', coalesce(b, ''), '\ue000'))",
    );
  });
});
