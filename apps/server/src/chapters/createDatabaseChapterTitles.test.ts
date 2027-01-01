import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { aMigratedDatabase } from "@ValenceServer/db/aMigratedDatabase";
import { book, bookChapter, library, mediaItem } from "@ValenceServer/db/Schema";
import { CHAPTER_SETTINGS_DEFAULTS } from "@ValenceContracts/schemas/ChapterSettings";
import { createDatabaseBookService } from "@ValenceServer/books/createDatabaseBookService";
import { aMediaItemRow } from "@ValenceServer/testing/aMediaItemRow";
import { createDatabaseChapterTitles } from "@ValenceServer/chapters/createDatabaseChapterTitles";

const STARTING_DATABASE_MS = 60_000;

/**
 * Chapter titles over a fresh database holding an audiobook of two unnamed tracks, a film with
 * chapters and one without.
 *
 * @returns The service, and the database.
 */
const aService = async () => {
  const db = await aMigratedDatabase();

  await db.insert(library).values({ id: "lib", name: "Everything", kind: "books", path: "/lib" });
  await db.insert(book).values({
    id: "book",
    libraryId: "lib",
    path: "/lib/Harbour Lights",
    title: "Harbour Lights",
    layout: "audio",
    direction: "leftToRight",
  });
  await db.insert(bookChapter).values(
    [1, 2].map((number) => ({
      id: `track${number.toString()}`,
      bookId: "book",
      path: `/lib/Harbour Lights/${number.toString()}.mp3`,
      title: `Track ${number.toString()}`,
      number,
      format: "mp3",
      sizeBytes: 1,
      pageCount: 0,
      modifiedAtMs: 0,
      durationSeconds: 100,
    })),
  );
  await db.insert(mediaItem).values([
    {
      ...aMediaItemRow("film", "lib"),
      chapters: [{ title: "Opening", startSeconds: 0, endSeconds: 90 }],
    },
    { ...aMediaItemRow("bare", "lib") },
  ]);

  return {
    db,
    service: createDatabaseChapterTitles(db, () => Promise.resolve(CHAPTER_SETTINGS_DEFAULTS)),
  };
};

const FOUND = {
  foundBy: "catalogue" as const,
  tried: ["catalogue" as const],
  lookedAt: "2026-12-22T00:00:00.000Z",
  lastsSeconds: 200,
  chapters: [
    { title: "Dawn", startSeconds: 0, endSeconds: 100 },
    { title: "Dusk", startSeconds: 100, endSeconds: 200 },
  ],
};

describe("createDatabaseChapterTitles", () => {
  it(
    "shows an audiobook’s found titles, and typed ones over them until they are given up",
    async () => {
      const { db, service } = await aService();

      await service.keepForBook("book", FOUND);
      await expect(service.ofBook("book")).resolves.toMatchObject({
        chapters: FOUND.chapters,
        use: "automatic",
        isEdited: false,
        foundBy: "catalogue",
      });

      await expect(
        service.saveBook("book", {
          use: "automatic",
          chapters: [
            { title: "Daybreak", startSeconds: 0 },
            { title: "Dusk", startSeconds: 100 },
          ],
        }),
      ).resolves.toMatchObject({
        isEdited: true,
        chapters: [{ title: "Daybreak" }, { title: "Dusk" }],
      });

      const read = await createDatabaseBookService(db, "/tmp").read("book");

      expect(read?.chapters.map((chapter) => chapter.title)).toEqual(["Daybreak", "Dusk"]);
      await expect(service.audiobookIds()).resolves.toEqual(["book"]);
      await expect(service.audiobook("book")).resolves.toBeNull();

      await expect(
        service.saveBook("book", { use: "files", chapters: null }),
      ).resolves.toMatchObject({
        isEdited: false,
        chapters: [{ title: "Track 1" }, { title: "Track 2" }],
      });
    },
    STARTING_DATABASE_MS,
  );

  it(
    "moves, adds and removes an audiobook’s chapters, wherever its files begin",
    async () => {
      const { db, service } = await aService();
      const saved = await service.saveBook("book", {
        use: "automatic",
        chapters: [
          { title: "Dawn", startSeconds: 0 },
          { title: "Noon", startSeconds: 40 },
          { title: "Dusk", startSeconds: 150 },
        ],
      });
      const chapters = [
        { title: "Dawn", startSeconds: 0, endSeconds: 40 },
        { title: "Noon", startSeconds: 40, endSeconds: 150 },
        { title: "Dusk", startSeconds: 150, endSeconds: 200 },
      ];

      expect(saved).toMatchObject({ isEdited: true, lastsSeconds: 200, chapters });

      const read = await createDatabaseBookService(db, "/tmp").read("book");

      expect(read?.chapters[1]?.marks).toEqual([
        { title: "Noon", startSeconds: 0, endSeconds: 50, continues: true },
        { title: "Dusk", startSeconds: 50, endSeconds: 100 },
      ]);

      await expect(
        service.saveBook("book", {
          use: "automatic",
          chapters: [{ title: "All of it", startSeconds: 0 }],
        }),
      ).resolves.toMatchObject({
        chapters: [{ title: "All of it", startSeconds: 0, endSeconds: 200 }],
      });
    },
    STARTING_DATABASE_MS,
  );

  it(
    "looks again for a book whose files were replaced by another edition",
    async () => {
      const { db, service } = await aService();

      await service.saveBook("book", {
        use: "automatic",
        chapters: [
          { title: "One", startSeconds: 0 },
          { title: "Two", startSeconds: 100 },
        ],
      });
      await db.update(bookChapter).set({ durationSeconds: 300 });

      await expect(service.ofBook("book")).resolves.toMatchObject({
        isEdited: false,
        chapters: [{ title: "Track 1" }, { title: "Track 2" }],
      });
      await expect(service.audiobook("book")).resolves.toMatchObject({ id: "book" });
    },
    STARTING_DATABASE_MS,
  );

  it(
    "looks for titles for a matched book only while its match does no more than number them",
    async () => {
      const { db, service } = await aService();
      const matched = (...titles: string[]) =>
        db.update(book).set({
          matchedChapters: titles.map((title, at) => ({
            title,
            startSeconds: at * 100,
            endSeconds: (at + 1) * 100,
          })),
        });

      await matched("Dawn", "Dusk");
      await expect(service.audiobook("book")).resolves.toBeNull();
      await expect(service.ofBook("book")).resolves.toMatchObject({ foundBy: "catalogue" });

      await matched("Chapter 1", "Chapter 2");
      await expect(service.audiobook("book")).resolves.toMatchObject({ id: "book" });
      await expect(
        service.saveBook("book", { use: "found", chapters: null }),
      ).resolves.toMatchObject({ foundBy: null, chapters: [{ title: "Chapter 1" }, {}] });

      await service.keepForBook("book", { ...FOUND, foundBy: "contents" });
      await expect(service.ofBook("book")).resolves.toMatchObject({
        foundBy: "contents",
        chapters: FOUND.chapters,
      });
    },
    STARTING_DATABASE_MS,
  );

  it(
    "refuses chapters starting after the end, and things that are not there",
    async () => {
      const { service } = await aService();

      await expect(
        service.saveBook("book", {
          use: "automatic",
          chapters: [
            { title: "One", startSeconds: 0 },
            { title: "Two", startSeconds: 500 },
          ],
        }),
      ).resolves.toBe("outOfOrder");
      await expect(service.saveMedia("nothing", { use: "files", chapters: null })).resolves.toBe(
        "unknown",
      );
      await expect(service.ofBook("nothing")).resolves.toBeNull();
    },
    STARTING_DATABASE_MS,
  );

  it(
    "keeps a film’s typed titles beside its own chapters, and lists only the films without any",
    async () => {
      const { db, service } = await aService();

      await expect(
        service.saveMedia("film", {
          use: "automatic",
          chapters: [{ title: "The Harbour", startSeconds: 0 }],
        }),
      ).resolves.toMatchObject({ isEdited: true, chapters: [{ title: "The Harbour" }] });

      const [row] = await db
        .select({ chapters: mediaItem.chapters })
        .from(mediaItem)
        .where(eq(mediaItem.id, "film"));

      expect(row?.chapters).toEqual([{ title: "Opening", startSeconds: 0, endSeconds: 90 }]);
      expect((await service.videos(true)).map((video) => video.id)).toEqual(["bare"]);
      await expect(service.videos(false)).resolves.toEqual([]);

      await service.saveMedia("film", { use: "found", chapters: null });
      expect((await service.videos(false)).map((video) => video.id)).toEqual(["film"]);
    },
    STARTING_DATABASE_MS,
  );
});
