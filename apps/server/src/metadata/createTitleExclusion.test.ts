import { describe, expect, it } from "vitest";
import { aMigratedDatabase } from "@ValenceServer/db/aMigratedDatabase";
import { library, mediaItem, series } from "@ValenceServer/db/Schema";
import { aMediaItemRow } from "@ValenceServer/testing/aMediaItemRow";
import { createMediaStore } from "@ValenceServer/library/createMediaStore";
import { isStillThere } from "@ValenceServer/visibility/isStillThere";
import { createTitleExclusion } from "@ValenceServer/metadata/createTitleExclusion";
import { createTitleListService } from "@ValenceServer/metadata/createTitleListService";
import type { TitleListQuery } from "@ValenceContracts/schemas/TitleList";

const STARTING_DATABASE_MS = 60_000;

const EXCLUDED: TitleListQuery = {
  libraryId: "lib",
  sort: "title",
  desc: false,
  show: "excluded",
  filter: [],
};

/**
 * A library holding a film in two versions and a programme of two episodes with one extra.
 *
 * @returns The database, the exclusion service, and what viewers and jobs are shown.
 */
const aLibrary = async () => {
  const db = await aMigratedDatabase();

  await db.insert(library).values({ id: "lib", name: "Everything", kind: "movies", path: "/lib" });
  await db
    .insert(series)
    .values({ id: "show", libraryId: "lib", key: "folder:Show", title: "Show" });

  const episode = { seriesId: "show", seriesTitle: "Show", seasonNumber: 1 };

  await db
    .insert(mediaItem)
    .values([
      aMediaItemRow("heat", "lib"),
      { ...aMediaItemRow("heat-4k", "lib"), parentId: "heat" },
      { ...aMediaItemRow("pilot", "lib"), ...episode, episodeNumber: 1 },
      { ...aMediaItemRow("second", "lib"), ...episode, episodeNumber: 2 },
      { ...aMediaItemRow("trailer", "lib"), ...episode, extraKind: "trailer" },
    ]);

  const shown = async () =>
    (await db.select({ id: mediaItem.id }).from(mediaItem).where(isStillThere()))
      .map((row) => row.id)
      .sort();

  return { db, exclusion: createTitleExclusion(db), shown };
};

describe("createTitleExclusion", () => {
  it(
    "hides a film and its versions from viewers and jobs until they are included again",
    async () => {
      const { db, exclusion, shown } = await aLibrary();

      await expect(exclusion.exclude(["heat", "gone"])).resolves.toEqual(["heat"]);
      await expect(shown()).resolves.toEqual(["pilot", "second", "trailer"]);

      const listed = await createTitleListService(db).list(EXCLUDED, undefined, 10);

      expect(listed.titles.map((title) => [title.id, title.excluded])).toEqual([["heat", 2]]);
      const files = await createTitleListService(db).filesOf("heat");

      expect(files?.excludedIds.toSorted()).toEqual(["heat", "heat-4k"]);

      await exclusion.include(["heat"]);

      await expect(shown()).resolves.toEqual(["heat", "heat-4k", "pilot", "second", "trailer"]);
    },
    STARTING_DATABASE_MS,
  );

  it(
    "takes a programme’s extras only once every episode is excluded",
    async () => {
      const { exclusion, shown } = await aLibrary();

      await exclusion.exclude(["pilot"]);

      await expect(shown()).resolves.toEqual(["heat", "heat-4k", "second", "trailer"]);

      await exclusion.exclude(["second"]);

      await expect(shown()).resolves.toEqual(["heat", "heat-4k"]);

      await exclusion.include(["pilot"]);

      await expect(shown()).resolves.toEqual(["heat", "heat-4k", "pilot", "trailer"]);
    },
    STARTING_DATABASE_MS,
  );

  it(
    "keeps the row, still marked, for the next scan to find",
    async () => {
      const { db, exclusion } = await aLibrary();

      await exclusion.exclude(["pilot"]);

      const stored = await createMediaStore(db).listStored("lib");

      expect(stored).toHaveLength(5);
      expect(stored.filter((item) => item.excludedAt).map((item) => item.path)).toHaveLength(1);
    },
    STARTING_DATABASE_MS,
  );
});
