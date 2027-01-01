import { afterAll, describe, expect, it } from "vitest";
import { createDatabase } from "@ValenceServer/db/createDatabase";
import { mediaItem } from "@ValenceServer/db/Schema";
import { isTheTrackNamed } from "@ValenceServer/music/isTheTrackNamed";

const { db, pool } = createDatabase("postgres://nobody@localhost:1/none");

afterAll(async () => {
  await pool.end();
});

describe("isTheTrackNamed", () => {
  it("matches the title and an artist whatever their case, taking neither as a pattern", () => {
    const asked = db
      .select({ id: mediaItem.id })
      .from(mediaItem)
      .where(isTheTrackNamed("100%_Pure", "The Signal Box"))
      .toSQL();

    expect(asked.sql).toContain('lower("media_item"."title") like lower($1)');
    expect(asked.sql).toContain('lower("music_artist"."name") like lower($2)');
    expect(asked.params).toEqual(["100\\%\\_Pure", "The Signal Box"]);
  });

  it("matches a straight or curly apostrophe alike", () => {
    const asked = db
      .select({ id: mediaItem.id })
      .from(mediaItem)
      .where(isTheTrackNamed("Don’t Look Back in Anger", "Guns N' Roses"))
      .toSQL();

    expect(asked.params).toEqual(["Don_t Look Back in Anger", "Guns N_ Roses"]);
  });
});
