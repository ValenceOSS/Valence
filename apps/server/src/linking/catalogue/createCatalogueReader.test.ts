import { describe, expect, it } from "vitest";
import { aMigratedDatabase } from "@ValenceServer/db/aMigratedDatabase";
import { book, bookChapter, library, mediaItem, series } from "@ValenceServer/db/Schema";
import { aMediaItemRow } from "@ValenceServer/testing/aMediaItemRow";
import { createCatalogueReader } from "@ValenceServer/linking/catalogue/createCatalogueReader";
import { SHARED_ELSEWHERE } from "@ValenceServer/linking/catalogue/SHARED_ELSEWHERE";
import type { LinkSharing } from "@ValenceContracts/schemas/LinkSharing";

const UP_TO_TWELVE: LinkSharing = {
  libraryIds: [],
  maximumAge: 12,
  allowsUnrated: false,
  namesTravel: true,
  showsActivity: false,
  mostStreams: null,
  qualityCeiling: null,
  takesTheirControls: false,
  allowsDownloads: false,
  takesTheirRequests: false,
  findsTheirSubtitles: true,
  playsDirect: false,
  invitesTheirPeople: true,
};

const STARTING_THE_DATABASE_MS = 60_000;

describe("createCatalogueReader", () => {
  it(
    "reads a library’s titles and their programmes, saying only that it has their files",
    async () => {
      const db = await aMigratedDatabase();

      await db.insert(library).values({ id: "shows", name: "Shows", kind: "shows", path: "/s" });
      await db
        .insert(series)
        .values({ id: "show", libraryId: "shows", key: "show", title: "Show" });
      await db.insert(mediaItem).values({
        ...aMediaItemRow("episode", "shows"),
        seriesId: "show",
        posterUrl: "/posters/episode.jpg",
      });

      const page = await createCatalogueReader(db)("shows", null);

      expect(page?.series.map((one) => one.id)).toEqual(["show"]);
      expect(page?.mediaItems[0]).toMatchObject({
        id: "episode",
        path: SHARED_ELSEWHERE,
        posterUrl: SHARED_ELSEWHERE,
        backdropUrl: null,
      });
      expect(page?.next).toBeNull();
    },
    STARTING_THE_DATABASE_MS,
  );

  it(
    "sends a server held to an age only the titles within it, and their programmes",
    async () => {
      const db = await aMigratedDatabase();

      await db.insert(library).values({ id: "shows", name: "Shows", kind: "shows", path: "/s" });
      await db.insert(series).values([
        { id: "young", libraryId: "shows", key: "young", title: "Young" },
        { id: "grown", libraryId: "shows", key: "grown", title: "Grown" },
      ]);
      await db.insert(mediaItem).values([
        { ...aMediaItemRow("a", "shows"), seriesId: "young", certificationAge: 12 },
        { ...aMediaItemRow("b", "shows"), seriesId: "grown", certificationAge: 15 },
        { ...aMediaItemRow("c", "shows"), seriesId: "grown", certificationAge: null },
      ]);

      const page = await createCatalogueReader(db)("shows", null, UP_TO_TWELVE);

      expect(page?.mediaItems.map((one) => one.id)).toEqual(["a"]);
      expect(page?.series.map((one) => one.id)).toEqual(["young"]);
      expect(
        (await createCatalogueReader(db)("shows", null, null))?.mediaItems.map((one) => one.id),
      ).toEqual(["a", "b", "c"]);
    },
    STARTING_THE_DATABASE_MS,
  );

  it(
    "still sends a title whose file has gone missing, marked so, for the other server to hide",
    async () => {
      const db = await aMigratedDatabase();
      const gone = new Date("2026-10-01T00:00:00.000Z");

      await db.insert(library).values({ id: "films", name: "Films", kind: "movies", path: "/f" });
      await db.insert(mediaItem).values({ ...aMediaItemRow("a", "films"), missingSince: gone });

      expect((await createCatalogueReader(db)("films", null))?.mediaItems[0]).toMatchObject({
        id: "a",
        missingSince: gone,
      });
    },
    STARTING_THE_DATABASE_MS,
  );

  it(
    "reads a page after the id the last one ended on",
    async () => {
      const db = await aMigratedDatabase();

      await db.insert(library).values({ id: "films", name: "Films", kind: "movies", path: "/f" });
      await db.insert(mediaItem).values([aMediaItemRow("a", "films"), aMediaItemRow("b", "films")]);

      expect(
        (await createCatalogueReader(db)("films", "a"))?.mediaItems.map((one) => one.id),
      ).toEqual(["b"]);
    },
    STARTING_THE_DATABASE_MS,
  );

  it(
    "reads a book library’s books and chapters, and nothing for a library there is not",
    async () => {
      const db = await aMigratedDatabase();

      await db.insert(library).values({ id: "books", name: "Books", kind: "books", path: "/b" });
      await db.insert(book).values({
        id: "dune",
        libraryId: "books",
        path: "/b/dune.epub",
        title: "Dune",
        layout: "reflow",
        direction: "leftToRight",
      });
      await db.insert(bookChapter).values({
        id: "one",
        bookId: "dune",
        path: "/b/dune.epub",
        number: 1,
        title: "One",
        format: "epub",
        sizeBytes: 1,
        modifiedAtMs: 0,
      });

      const read = createCatalogueReader(db);
      const page = await read("books", null);

      expect(page?.books[0]).toMatchObject({
        id: "dune",
        path: SHARED_ELSEWHERE,
        posterUrl: null,
      });
      expect(page?.chapters[0]).toMatchObject({ id: "one", path: SHARED_ELSEWHERE });
      expect(page?.mediaItems).toEqual([]);
      expect(await read("nowhere", null)).toBeNull();
    },
    STARTING_THE_DATABASE_MS,
  );
});
