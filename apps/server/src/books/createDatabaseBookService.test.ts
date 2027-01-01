import { access, mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { aMigratedDatabase } from "@ValenceServer/db/aMigratedDatabase";
import {
  book,
  bookChapter,
  favourite,
  library,
  libraryBlock,
  rating,
  share,
  user,
  viewerProfile,
} from "@ValenceServer/db/Schema";
import { createDatabaseBookService } from "@ValenceServer/books/createDatabaseBookService";
import { openBookFile } from "@ValenceServer/books/openBookFile";
import type { AudiobookFound } from "@ValenceServer/books/matching/AudiobookFound";
import type { BookMatching } from "@ValenceServer/books/BookMatching";
import type { BookRow } from "@ValenceServer/books/scanBookLibrary";

vi.mock("@ValenceServer/books/openBookFile", () => ({ openBookFile: vi.fn() }));

const STARTING_POSTGRES_MS = 60_000;

const SERVER = { kind: "server" } as const;

const ADA = {
  kind: "account",
  accountId: "ada",
  profileId: "reader",
  isAdministrator: false,
} as const;

const DUNE: BookRow = {
  libraryId: "books",
  path: "/books/Dune",
  title: "Dune",
  layout: "reflow",
  direction: "leftToRight",
  year: 1965,
  authors: ["Frank Herbert"],
  overview: "Spice.",
  series: null,
};

/**
 * A chapter of Dune as a scan would find it.
 *
 * @param path - Where its file is.
 * @param number - Which chapter it is.
 * @param format - What kind of file it is.
 * @returns The chapter.
 */
const chapterOf = (path: string, number: number, format: "epub" | "mp3" = "epub") => ({
  bookPath: DUNE.path,
  path,
  number,
  title: `Part ${number.toString()}`,
  format,
  pageCount: format === "epub" ? 100 : null,
  durationSeconds: format === "mp3" ? 600 : null,
  marks: [],
  sizeBytes: 1000,
  modifiedAtMs: 1,
});

const FOUND: AudiobookFound = {
  source: "audible",
  id: "B000000001",
  asin: "B000000001",
  title: "Dune",
  subtitle: null,
  authors: ["Frank Herbert"],
  narrators: ["Sam Reader"],
  series: { name: "Roads", position: 2 },
  year: 2020,
  runtimeSeconds: 1200,
  language: "English",
  publisher: "Big House",
  coverUrl: null,
  isAbridged: false,
  overview: null,
  genres: [],
};

const MATCHING: BookMatching = {
  search: () => Promise.resolve([]),
  describe: () =>
    Promise.resolve({
      title: "Dune (corrected)",
      year: 1966,
      overview: "Corrected.",
      posterUrl: null,
      authors: ["F. Herbert"],
      subjects: [],
    }),
  picture: () => Promise.resolve(null),
};

/**
 * A book service over a fresh database holding a book library and one profile reading from it.
 *
 * @returns The service and the database under it.
 */
const aShelf = async () => {
  const db = await aMigratedDatabase();

  await db.insert(user).values({ id: "ada", name: "Ada", email: "ada@example.com" });
  await db
    .insert(viewerProfile)
    .values({ id: "reader", userId: "ada", name: "Ada", colour: "pink" });
  await db.insert(library).values({ id: "books", name: "Books", kind: "books", path: "/books" });

  const cacheDir = await mkdtemp(join(tmpdir(), "valence-books-"));
  const service = createDatabaseBookService(db, cacheDir, MATCHING);

  return { db, service, cacheDir };
};

describe("createDatabaseBookService", { timeout: STARTING_POSTGRES_MS }, () => {
  beforeEach(() => {
    vi.mocked(openBookFile).mockReset().mockResolvedValue(null);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("hands back the same id when a book is scanned again, keeping a correction over the file", async () => {
    const { service } = await aShelf();
    const first = await service.upsertBook(DUNE);

    await service.upsertChapter("books", chapterOf("/books/Dune/1.epub", 1));
    await expect(service.correct(first ?? "", 1)).resolves.toBe(true);

    const again = await service.upsertBook({ ...DUNE, title: "dune", authors: ["Herbert"] });

    expect(again).toBe(first);
    expect((await service.find(SERVER, {}))[0]).toMatchObject({
      title: "Dune (corrected)",
      authors: ["F. Herbert"],
      year: 1966,
    });

    await expect(service.forgetCorrection(first ?? "")).resolves.toBe(true);
    await service.upsertBook({ ...DUNE, title: "dune", authors: ["Herbert"] });

    expect((await service.find(SERVER, {}))[0]).toMatchObject({
      title: "dune",
      authors: ["Herbert"],
    });
  });

  it("takes only the fields chosen from a recording, and keeps them over later scans", async () => {
    const { service } = await aShelf();
    const id = (await service.upsertBook({ ...DUNE, narrators: ["File Reader"] })) ?? "";

    await service.upsertChapter("books", chapterOf("/books/Dune/1.mp3", 1, "mp3"));
    await expect(
      service.applyAudiobookMatch(
        id,
        { ...FOUND, isAbridged: true },
        {
          fields: ["narrators", "series", "publisher"],
          cover: null,
          chapters: null,
        },
      ),
    ).resolves.toBe(true);
    await service.upsertBook({ ...DUNE, title: "dune", narrators: ["Someone Else"] });

    const [kept] = await service.find(SERVER, {});

    expect(kept).toMatchObject({
      title: "dune",
      narrators: ["Sam Reader"],
      series: { name: "Roads", position: 2 },
      publisher: "Big House",
      subtitle: null,
      isAbridged: true,
      match: { state: "matched", source: "audible" },
    });
  });

  it("describes an audiobook for matching: how long its files last, where they are and the ASIN its folder names", async () => {
    const { service } = await aShelf();
    const id = (await service.upsertBook({ ...DUNE, path: "/books/Dune [B000000001]" })) ?? "";

    await service.upsertChapter("books", {
      ...chapterOf("/books/Dune [B000000001]/1.mp3", 1, "mp3"),
      bookPath: "/books/Dune [B000000001]",
    });
    await service.upsertChapter("books", {
      ...chapterOf("/books/Dune [B000000001]/2.mp3", 2, "mp3"),
      bookPath: "/books/Dune [B000000001]",
    });

    expect(await service.readMatchSubject(id)).toMatchObject({
      seconds: 1200,
      files: ["Dune [B000000001]/1.mp3", "Dune [B000000001]/2.mp3"],
      asin: "B000000001",
    });
  });

  it("lays a recording’s chapters over the files it was matched to", async () => {
    const { service } = await aShelf();
    const id = (await service.upsertBook(DUNE)) ?? "";

    await service.upsertChapter("books", chapterOf("/books/Dune/1.mp3", 1, "mp3"));
    await service.upsertChapter("books", chapterOf("/books/Dune/2.mp3", 2, "mp3"));
    await service.applyAudiobookMatch(id, FOUND, {
      fields: ["chapters"],
      cover: null,
      chapters: [
        { title: "Arrival", startSeconds: 0, endSeconds: 600 },
        { title: "The Desert", startSeconds: 600, endSeconds: 1200 },
      ],
    });

    expect((await service.read(id))?.chapters.map((chapter) => chapter.title)).toEqual([
      "Arrival",
      "The Desert",
    ]);
  });

  it("forgets a match entirely, so the files are read afresh at the next scan", async () => {
    const { db, service } = await aShelf();
    const id = (await service.upsertBook(DUNE)) ?? "";

    await service.upsertChapter("books", chapterOf("/books/Dune/1.mp3", 1, "mp3"));
    await service.applyAudiobookMatch(id, FOUND, {
      fields: ["title", "publisher"],
      cover: null,
      chapters: null,
    });
    await service.setMatchState(id, "review");
    await expect(service.forgetCorrection(id)).resolves.toBe(true);

    expect((await service.find(SERVER, {}))[0]).toMatchObject({
      publisher: null,
      isAbridged: null,
      match: { state: null, source: null },
    });
    expect(
      (await db.select({ at: bookChapter.modifiedAtMs }).from(bookChapter)).map((row) => row.at),
    ).toEqual([0]);

    await service.upsertBook({ ...DUNE, title: "dune" });

    expect((await service.find(SERVER, {}))[0]?.title).toBe("dune");
  });

  it("drops edits made over a match’s chapters with the match, and keeps the others", async () => {
    const { db, service } = await aShelf();
    const id = (await service.upsertBook(DUNE)) ?? "";
    const chapters = [{ title: "Arrival", startSeconds: 0, endSeconds: 600 }];
    const readEdits = async () => (await db.select().from(book).where(eq(book.id, id)))[0];
    const edit = (use: "automatic" | "files") => ({
      use,
      edited: { lastsSeconds: 600, chapters },
    });

    await db.update(book).set({ chapterEdits: edit("automatic") });
    await service.forgetCorrection(id);
    expect((await readEdits())?.chapterEdits).toEqual(edit("automatic"));

    await db.update(book).set({ chapterEdits: edit("files"), matchedChapters: chapters });
    await service.forgetCorrection(id);
    expect((await readEdits())?.chapterEdits).toEqual(edit("files"));

    await db.update(book).set({ chapterEdits: edit("automatic"), matchedChapters: chapters });
    await service.forgetCorrection(id);
    expect((await readEdits())?.chapterEdits).toBeNull();
  });

  it("falls back to the folder art when the cover inside an audiobook will not draw", async () => {
    const { db, service, cacheDir } = await aShelf();
    const folder = join(cacheDir, "Dune");

    await mkdir(folder);
    await db.update(library).set({ path: cacheDir }).where(eq(library.id, "books"));
    await writeFile(
      join(folder, "cover.png"),
      await sharp({ create: { width: 8, height: 8, channels: 3, background: "#fff" } })
        .png()
        .toBuffer(),
    );

    const id = await service.upsertBook({ ...DUNE, path: folder });

    await service.upsertChapter("books", {
      ...chapterOf(join(folder, "1.mp3"), 1, "mp3"),
      bookPath: folder,
    });
    vi.mocked(openBookFile).mockResolvedValueOnce({
      layout: "audio",
      durationSeconds: 600,
      marks: [],
      track: null,
      readCover: () =>
        Promise.resolve({ bytes: Uint8Array.from([1, 2, 3]), contentType: "image/jpeg" }),
    });

    expect(await service.readCover(id ?? "")).toMatchObject({ contentType: "image/webp" });
  });

  it("shows an audiobook’s own picture over a cover Open Library was guessed to have", async () => {
    const { service, cacheDir } = await aShelf();
    const id = await service.upsertBook(DUNE);
    const guessed = Uint8Array.from([9, 9, 9]);
    const carried = await sharp({
      create: { width: 8, height: 8, channels: 3, background: "#000" },
    })
      .png()
      .toBuffer();

    await service.upsertChapter("books", chapterOf("/books/Dune/1.mp3", 1, "mp3"));
    await mkdir(join(cacheDir, "book-covers-found"), { recursive: true });
    await writeFile(join(cacheDir, "book-covers-found", `${id ?? ""}.webp`), guessed);
    vi.mocked(openBookFile).mockResolvedValueOnce({
      layout: "audio",
      durationSeconds: 600,
      marks: [],
      track: null,
      readCover: () =>
        Promise.resolve({ bytes: new Uint8Array(carried), contentType: "image/png" }),
    });

    const cover = await service.readCover(id ?? "");

    expect(cover).not.toBeNull();
    expect(cover?.bytes).not.toEqual(guessed);
  });

  it("drops the cover of an earlier correction when the new one will not draw", async () => {
    const db = await aMigratedDatabase();
    const cacheDir = await mkdtemp(join(tmpdir(), "valence-books-"));
    const service = createDatabaseBookService(db, cacheDir, {
      ...MATCHING,
      describe: () =>
        Promise.resolve({
          title: "Dune (corrected)",
          year: 1966,
          overview: "Corrected.",
          posterUrl: "https://covers.example/dune-M.jpg",
          authors: ["F. Herbert"],
          subjects: [],
        }),
      picture: () => Promise.resolve(Uint8Array.from([1, 2, 3])),
    });

    await db.insert(library).values({ id: "books", name: "Books", kind: "books", path: "/books" });

    const id = await service.upsertBook(DUNE);
    const chosen = join(cacheDir, "book-covers", `${id ?? ""}.webp`);

    await mkdir(join(cacheDir, "book-covers"), { recursive: true });
    await writeFile(chosen, "the earlier correction");

    await expect(service.correct(id ?? "", 1)).resolves.toBe(true);
    await expect(access(chosen)).rejects.toThrow();
  });

  it("searches and corrects through the way a page asks, where there is one, not the background’s", async () => {
    const db = await aMigratedDatabase();
    const cacheDir = await mkdtemp(join(tmpdir(), "valence-books-"));
    const background = {
      ...MATCHING,
      search: vi.fn(MATCHING.search),
      describe: vi.fn(MATCHING.describe),
    };
    const now = { ...MATCHING, search: vi.fn(MATCHING.search), describe: vi.fn(MATCHING.describe) };
    const service = createDatabaseBookService(db, cacheDir, { ...background, now });

    await db.insert(library).values({ id: "books", name: "Books", kind: "books", path: "/books" });

    const id = await service.upsertBook(DUNE);

    await service.searchMatches("dune");
    await service.correct(id ?? "", 1);

    expect(now.search).toHaveBeenCalledWith("dune");
    expect(now.describe).toHaveBeenCalledWith(1);
    expect(background.search).not.toHaveBeenCalled();
    expect(background.describe).not.toHaveBeenCalled();
  });

  it("says a correction or its forgetting changed nothing for a book that is not there", async () => {
    const { service } = await aShelf();

    await expect(service.correct("missing", 1)).resolves.toBe(false);
    await expect(service.forgetCorrection("missing")).resolves.toBe(false);
  });

  it("touches no file for a book that is not there, whatever its id spells", async () => {
    const { service, cacheDir } = await aShelf();
    const elsewhere = join(cacheDir, "elsewhere.webp");

    await writeFile(elsewhere, "not a cover");

    await expect(service.forgetCorrection("../elsewhere")).resolves.toBe(false);
    await expect(access(elsewhere)).resolves.toBeUndefined();
  });

  it("keeps one row per chapter however often it is scanned, and counts what is heard", async () => {
    const { service } = await aShelf();

    await service.upsertBook(DUNE);
    await service.upsertChapter("books", chapterOf("/books/Dune/1.epub", 1));
    await service.upsertChapter("books", chapterOf("/books/Dune/1.epub", 1));
    await service.upsertChapter("books", chapterOf("/books/Dune/2.mp3", 2, "mp3"));

    expect((await service.find(SERVER, {}))[0]).toMatchObject({
      chapterCount: 2,
      hasText: true,
      hasAudio: true,
      sizeBytes: 2000,
    });
  });

  it("draws a book whose text has gone as an audiobook, whatever it was first stored as", async () => {
    const { service } = await aShelf();

    await service.upsertBook(DUNE);
    await service.upsertChapter("books", chapterOf("/books/Dune/1.epub", 1));
    await service.upsertChapter("books", chapterOf("/books/Dune/2.mp3", 2, "mp3"));

    expect((await service.find(SERVER, {}))[0]).toMatchObject({ layout: "reflow" });

    await service.setAside("books", ["/books/Dune/1.epub"], new Date("2026-09-01T00:00:00.000Z"));

    expect((await service.find(SERVER, {}))[0]).toMatchObject({
      layout: "audio",
      hasText: false,
      hasAudio: true,
    });
  });

  it("keeps a book whose chapters go missing out of sight, without forgetting it, until they return", async () => {
    const { db, service } = await aShelf();
    const id = (await service.upsertBook(DUNE)) ?? "";
    const gone = new Date("2026-09-01T00:00:00.000Z");

    await service.upsertChapter("books", chapterOf("/books/Dune/1.epub", 1));
    await service.upsertChapter("books", chapterOf("/books/Dune/2.epub", 2));
    await service.setAside("books", ["/books/Dune/2.epub"], gone);

    expect((await service.find(SERVER, {}))[0]).toMatchObject({ chapterCount: 1 });
    expect((await service.read(id))?.chapters.map((chapter) => chapter.number)).toEqual([1]);

    await service.setAside("books", ["/books/Dune/1.epub"], gone);
    await service.markScanned("books");

    await expect(service.find(SERVER, {})).resolves.toEqual([]);
    await expect(service.read(id)).resolves.toBeNull();
    await expect(db.select({ id: book.id }).from(book)).resolves.toEqual([{ id }]);
    await expect(
      service.listMissingSince("books", new Date("2026-09-02T00:00:00.000Z")),
    ).resolves.toEqual(expect.arrayContaining(["/books/Dune/1.epub", "/books/Dune/2.epub"]));

    await service.markFound("books", ["/books/Dune/1.epub", "/books/Dune/2.epub"]);

    expect((await service.find(SERVER, {}))[0]).toMatchObject({ chapterCount: 2 });
    await expect(
      service.listMissingSince("books", new Date("2026-10-23T00:00:00.000Z")),
    ).resolves.toEqual([]);
  });

  it("finds a book by its title, overview or author whatever the case", async () => {
    const { service } = await aShelf();

    await service.upsertBook(DUNE);
    await service.upsertChapter("books", chapterOf("/books/Dune/1.epub", 1));

    for (const search of ["dUNE", "SPICE", "herbert"]) {
      expect((await service.find(SERVER, { search })).map((one) => one.title)).toEqual(["Dune"]);
    }

    await expect(service.find(SERVER, { search: "Asimov" })).resolves.toEqual([]);
  });

  it("opens a book at no place in a chapter that has gone missing, and keeps that place for its return", async () => {
    const { service } = await aShelf();
    const bookId = (await service.upsertBook(DUNE)) ?? "";

    await service.upsertChapter("books", chapterOf("/books/Dune/1.epub", 1));
    await service.upsertChapter("books", chapterOf("/books/Dune/2.epub", 2));

    const [one, two] = ((await service.read(bookId))?.chapters ?? []).map((chapter) => chapter.id);
    const place = { pageNumber: 5, fraction: null, isFinished: false };

    await service.saveProgress("reader", one ?? "", place);
    await service.saveProgress("reader", two ?? "", place);
    await service.setAside("books", ["/books/Dune/2.epub"], new Date("2026-10-01T00:00:00.000Z"));

    expect((await service.readProgress("reader", bookId)).map((row) => row.chapterId)).toEqual([
      one,
    ]);
    await expect(service.canReach(null, bookId, two)).resolves.toBe(false);
    await expect(service.saveProgress("reader", two ?? "", place)).resolves.toBe(false);

    await service.markFound("books", ["/books/Dune/2.epub"]);

    expect(
      (await service.readProgress("reader", bookId)).map((row) => row.chapterId).toSorted(),
    ).toEqual([one, two].toSorted());
  });

  it("keeps one place per chapter, and lists each book by the place read most recently", async () => {
    const { db, service } = await aShelf();
    const bookId = (await service.upsertBook(DUNE)) ?? "";

    await service.upsertChapter("books", chapterOf("/books/Dune/1.epub", 1));
    await service.upsertChapter("books", chapterOf("/books/Dune/2.epub", 2));

    const chapters = (await service.read(bookId))?.chapters ?? [];
    const [one, two] = chapters.map((chapter) => chapter.id);

    vi.useFakeTimers({ toFake: ["Date"] });

    vi.setSystemTime(Date.UTC(2026, 8, 30, 20, 0));
    await service.saveProgress("reader", one ?? "", {
      pageNumber: 5,
      fraction: null,
      isFinished: false,
    });
    vi.setSystemTime(Date.UTC(2026, 8, 30, 20, 1));
    await service.saveProgress("reader", two ?? "", {
      pageNumber: 2,
      fraction: null,
      isFinished: false,
    });
    vi.setSystemTime(Date.UTC(2026, 8, 30, 20, 2));
    await service.saveProgress("reader", one ?? "", {
      pageNumber: 9,
      fraction: null,
      isFinished: false,
    });

    const places = await service.readProgress("reader", bookId);

    expect(places).toHaveLength(2);
    expect(places.find((place) => place.chapterId === one)?.pageNumber).toBe(9);

    const reading = await service.listReading(SERVER, "reader", 10);

    expect(reading).toHaveLength(1);
    expect(reading[0]).toMatchObject({ chapterId: one, pageNumber: 9 });
    expect((await db.select().from(book).where(eq(book.id, bookId))).length).toBe(1);
  });

  it("keeps bookmarks in the order they come in the book, and none in a chapter gone missing", async () => {
    const { service } = await aShelf();
    const bookId = (await service.upsertBook(DUNE)) ?? "";

    await service.upsertChapter("books", chapterOf("/books/Dune/2.epub", 2));
    await service.upsertChapter("books", chapterOf("/books/Dune/1.epub", 1));

    const [one, two] = ((await service.read(bookId))?.chapters ?? []).map((chapter) => chapter.id);
    const bare = { pageShown: null, excerpt: null, picture: null };

    await expect(
      service.saveBookmark("reader", "mark-c", {
        chapterId: two ?? "",
        pageNumber: null,
        fraction: 0.1,
        ...bare,
      }),
    ).resolves.toBe(true);
    await service.saveBookmark("reader", "mark-b", {
      chapterId: one ?? "",
      pageNumber: null,
      fraction: 0.75,
      pageShown: null,
      excerpt: "The spice must flow.",
      picture: null,
    });
    await service.saveBookmark("reader", "mark-a", {
      chapterId: one ?? "",
      pageNumber: null,
      fraction: 0.25,
      ...bare,
    });

    const marks = await service.readBookmarks("reader", bookId);

    expect(marks.map((mark) => mark.id)).toEqual(["mark-a", "mark-b", "mark-c"]);
    expect(marks[1]).toMatchObject({
      bookId,
      chapterId: one,
      pageNumber: null,
      fraction: 0.75,
      pageShown: null,
      excerpt: "The spice must flow.",
      picture: null,
    });
    expect(Number.isNaN(Date.parse(marks[1]?.createdAt ?? ""))).toBe(false);

    await service.setAside("books", ["/books/Dune/2.epub"], new Date("2026-10-01T00:00:00.000Z"));

    expect((await service.readBookmarks("reader", bookId)).map((mark) => mark.id)).toEqual([
      "mark-a",
      "mark-b",
    ]);
    await expect(
      service.saveBookmark("reader", "mark-d", {
        chapterId: two ?? "",
        pageNumber: 1,
        fraction: null,
        ...bare,
      }),
    ).resolves.toBe(false);
  });

  it("keeps a bookmark once, to the profile that made it, and removes it for that profile alone", async () => {
    const { db, service } = await aShelf();
    const bookId = (await service.upsertBook(DUNE)) ?? "";

    await db
      .insert(viewerProfile)
      .values({ id: "another", userId: "ada", name: "Another", colour: "blue" });
    await service.upsertChapter("books", chapterOf("/books/Dune/1.epub", 1));

    const [one] = ((await service.read(bookId))?.chapters ?? []).map((chapter) => chapter.id);
    const place = {
      chapterId: one ?? "",
      pageNumber: 3,
      fraction: null,
      pageShown: null,
      excerpt: null,
      picture: null,
    };

    await expect(service.saveBookmark("reader", "mark", place)).resolves.toBe(true);
    await expect(service.saveBookmark("reader", "mark", place)).resolves.toBe(true);
    await expect(
      service.saveBookmark("another", "mark", { ...place, pageNumber: 9 }),
    ).resolves.toBe(false);
    await service.forgetBookmark("another", "mark");

    expect((await service.readBookmarks("reader", bookId)).map((mark) => mark.pageNumber)).toEqual([
      3,
    ]);
    await expect(service.readBookmarks("another", bookId)).resolves.toEqual([]);

    await service.forgetBookmark("reader", "mark");

    await expect(service.readBookmarks("reader", bookId)).resolves.toEqual([]);
  });

  it("says there is no chapter to bookmark where there is none", async () => {
    const { service } = await aShelf();

    await expect(
      service.saveBookmark("reader", "mark", {
        chapterId: "nowhere",
        pageNumber: 1,
        fraction: null,
        pageShown: null,
        excerpt: null,
        picture: null,
      }),
    ).resolves.toBe(false);
  });

  it("keeps one place in an audiobook, moved on each time it is saved", async () => {
    const { service } = await aShelf();
    const bookId = (await service.upsertBook(DUNE)) ?? "";

    await service.upsertChapter("books", chapterOf("/books/Dune/1.mp3", 1, "mp3"));
    await service.upsertChapter("books", chapterOf("/books/Dune/2.mp3", 2, "mp3"));

    const [one, two] = ((await service.read(bookId))?.chapters ?? []).map((chapter) => chapter.id);

    await service.saveListening("reader", bookId, {
      chapterId: one ?? "",
      positionSeconds: 30,
      isFinished: false,
    });
    await service.saveListening("reader", bookId, {
      chapterId: two ?? "",
      positionSeconds: 45,
      isFinished: false,
    });

    await expect(service.readListening("reader", bookId)).resolves.toMatchObject({
      chapterId: two,
      positionSeconds: 45,
    });
  });

  it("puts a book read as one book per disc back together, keeping what was kept of it", async () => {
    const { service } = await aShelf();
    const disc = (number: number) => ({ ...DUNE, path: `/books/Dune/CD${number.toString()}` });
    const track = (number: number) => ({
      ...chapterOf(`/books/Dune/CD${number.toString()}/01.mp3`, number * 1000 + 1, "mp3"),
      bookPath: disc(number).path,
    });
    const first = (await service.upsertBook(disc(1))) ?? "";
    const second = (await service.upsertBook(disc(2))) ?? "";

    await service.upsertChapter("books", track(1));
    await service.upsertChapter("books", track(2));

    const [heard] = (await service.read(first))?.chapters ?? [];
    const [moving] = (await service.read(second))?.chapters ?? [];

    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(Date.UTC(2026, 11, 1, 20, 0));
    await service.saveListening("reader", second, {
      chapterId: moving?.id ?? "",
      positionSeconds: 90,
      isFinished: false,
    });
    vi.setSystemTime(Date.UTC(2026, 11, 1, 21, 0));
    await service.saveListening("reader", first, {
      chapterId: heard?.id ?? "",
      positionSeconds: 30,
      isFinished: false,
    });

    await service.regroup("books", { path: track(1).path, from: disc(1).path, to: DUNE.path });
    await service.regroup("books", { path: track(2).path, from: disc(2).path, to: DUNE.path });

    expect((await service.read(first))?.chapters.map((chapter) => chapter.id)).toEqual([
      heard?.id,
      moving?.id,
    ]);
    await expect(service.read(second)).resolves.toBeNull();
    await expect(service.readListening("reader", first)).resolves.toMatchObject({
      chapterId: heard?.id,
      positionSeconds: 30,
    });
    await expect(service.upsertBook(DUNE)).resolves.toBe(first);
  });

  it("carries somebody’s place over with the part they were in, where they had none in the book it joins", async () => {
    const { service } = await aShelf();
    const into = (await service.upsertBook(DUNE)) ?? "";
    const from = (await service.upsertBook({ ...DUNE, path: "/books/Dune/CD2" })) ?? "";

    await service.upsertChapter("books", chapterOf("/books/Dune/CD1/01.mp3", 1001, "mp3"));
    await service.upsertChapter("books", {
      ...chapterOf("/books/Dune/CD2/01.mp3", 2001, "mp3"),
      bookPath: "/books/Dune/CD2",
    });

    const [part] = (await service.read(from))?.chapters ?? [];

    await service.saveListening("reader", from, {
      chapterId: part?.id ?? "",
      positionSeconds: 90,
      isFinished: false,
    });
    await service.regroup("books", {
      path: "/books/Dune/CD2/01.mp3",
      from: "/books/Dune/CD2",
      to: DUNE.path,
    });

    await expect(service.readListening("reader", into)).resolves.toMatchObject({
      chapterId: part?.id,
      positionSeconds: 90,
    });
    expect(
      (await service.listStored("books")).find((one) => one.path === "/books/Dune/CD2/01.mp3"),
    ).toMatchObject({ modifiedAtMs: 0, bookPath: DUNE.path });
  });

  it("keeps where somebody listened last, when they had a place on two discs", async () => {
    const { service } = await aShelf();
    const into = (await service.upsertBook(DUNE)) ?? "";
    const from = (await service.upsertBook({ ...DUNE, path: "/books/Dune/CD2" })) ?? "";

    await service.upsertChapter("books", chapterOf("/books/Dune/CD1/01.mp3", 1001, "mp3"));
    await service.upsertChapter("books", {
      ...chapterOf("/books/Dune/CD2/01.mp3", 2001, "mp3"),
      bookPath: "/books/Dune/CD2",
    });

    const [earlier] = (await service.read(into))?.chapters ?? [];
    const [later] = (await service.read(from))?.chapters ?? [];

    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(Date.UTC(2026, 11, 1, 20, 0));
    await service.saveListening("reader", into, {
      chapterId: earlier?.id ?? "",
      positionSeconds: 30,
      isFinished: false,
    });
    vi.setSystemTime(Date.UTC(2026, 11, 1, 21, 0));
    await service.saveListening("reader", from, {
      chapterId: later?.id ?? "",
      positionSeconds: 90,
      isFinished: false,
    });
    await service.regroup("books", {
      path: "/books/Dune/CD2/01.mp3",
      from: "/books/Dune/CD2",
      to: DUNE.path,
    });

    await expect(service.readListening("reader", into)).resolves.toMatchObject({
      chapterId: later?.id,
      positionSeconds: 90,
    });
  });

  it("has every file of a disc read again when its book becomes the whole book, so none is left half moved", async () => {
    const { service } = await aShelf();
    const disc = { ...DUNE, path: "/books/Dune/CD1" };

    await service.upsertBook(disc);
    await service.upsertChapter("books", {
      ...chapterOf("/books/Dune/CD1/01.mp3", 1, "mp3"),
      bookPath: disc.path,
    });
    await service.upsertChapter("books", {
      ...chapterOf("/books/Dune/CD1/02.mp3", 2, "mp3"),
      bookPath: disc.path,
    });
    await service.regroup("books", {
      path: "/books/Dune/CD1/01.mp3",
      from: disc.path,
      to: DUNE.path,
    });

    expect(
      (await service.listStored("books")).map(({ path, modifiedAtMs, bookPath }) => ({
        path,
        modifiedAtMs,
        bookPath,
      })),
    ).toEqual(
      expect.arrayContaining([
        { path: "/books/Dune/CD1/01.mp3", modifiedAtMs: 0, bookPath: DUNE.path },
        { path: "/books/Dune/CD1/02.mp3", modifiedAtMs: 0, bookPath: DUNE.path },
      ]),
    );
  });

  it("carries what was kept, rated and shared of a later disc over to the whole book", async () => {
    const { db, service } = await aShelf();
    const into = (await service.upsertBook(DUNE)) ?? "";
    const from = (await service.upsertBook({ ...DUNE, path: "/books/Dune/CD2" })) ?? "";

    await service.upsertChapter("books", chapterOf("/books/Dune/CD1/01.mp3", 1001, "mp3"));
    await service.upsertChapter("books", {
      ...chapterOf("/books/Dune/CD2/01.mp3", 2001, "mp3"),
      bookPath: "/books/Dune/CD2",
    });
    await db.insert(favourite).values({ id: "kept-disc", profileId: "reader", bookId: from });
    await db.insert(rating).values([
      {
        id: "older",
        profileId: "reader",
        bookId: into,
        stars: 2,
        updatedAt: new Date("2026-12-01T20:00:00Z"),
      },
      {
        id: "newer",
        profileId: "reader",
        bookId: from,
        stars: 5,
        updatedAt: new Date("2026-12-01T21:00:00Z"),
      },
    ]);
    await db.insert(share).values({
      id: "shared-disc",
      tokenHash: "a-hash",
      kind: "book",
      bookId: from,
      createdBy: "ada",
      createdAt: new Date(),
    });

    await service.regroup("books", {
      path: "/books/Dune/CD2/01.mp3",
      from: "/books/Dune/CD2",
      to: DUNE.path,
    });

    await expect(
      db
        .select({ bookId: favourite.bookId })
        .from(favourite)
        .where(eq(favourite.profileId, "reader")),
    ).resolves.toEqual([{ bookId: into }]);
    await expect(
      db
        .select({ bookId: rating.bookId, stars: rating.stars })
        .from(rating)
        .where(eq(rating.profileId, "reader")),
    ).resolves.toEqual([{ bookId: into, stars: 5 }]);
    await expect(
      db.select({ bookId: share.bookId }).from(share).where(eq(share.id, "shared-disc")),
    ).resolves.toEqual([{ bookId: into }]);
    await expect(service.read(from)).resolves.toBeNull();
  });

  it("drops a disc’s copy of a part the whole book already holds, rather than failing the scan", async () => {
    const { service } = await aShelf();
    const into = (await service.upsertBook(DUNE)) ?? "";
    const from = (await service.upsertBook({ ...DUNE, path: "/books/Dune/CD2" })) ?? "";

    await service.upsertChapter("books", chapterOf("/books/Dune/CD2/01.mp3", 2001, "mp3"));
    await service.upsertChapter("books", {
      ...chapterOf("/books/Dune/CD2/01.mp3", 2001, "mp3"),
      bookPath: "/books/Dune/CD2",
    });

    await service.regroup("books", {
      path: "/books/Dune/CD2/01.mp3",
      from: "/books/Dune/CD2",
      to: DUNE.path,
    });

    expect(
      (await service.listStored("books")).map(({ path, bookPath }) => ({ path, bookPath })),
    ).toEqual([{ path: "/books/Dune/CD2/01.mp3", bookPath: DUNE.path }]);
    expect((await service.read(into))?.chapters).toHaveLength(1);
    await expect(service.read(from)).resolves.toBeNull();
  });

  it("moves the places and bookmarks on a disc’s copy of a part onto the copy the whole book holds", async () => {
    const { service } = await aShelf();
    const into = (await service.upsertBook(DUNE)) ?? "";
    const from = (await service.upsertBook({ ...DUNE, path: "/books/Dune/CD2" })) ?? "";

    await service.upsertChapter("books", chapterOf("/books/Dune/CD2/01.epub", 2001));
    await service.upsertChapter("books", {
      ...chapterOf("/books/Dune/CD2/01.epub", 2001),
      bookPath: "/books/Dune/CD2",
    });

    const [kept] = (await service.read(into))?.chapters ?? [];
    const [copy] = (await service.read(from))?.chapters ?? [];

    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(Date.UTC(2026, 11, 1, 20, 0));
    await service.saveProgress("reader", kept?.id ?? "", {
      pageNumber: 3,
      fraction: null,
      isFinished: false,
    });
    vi.setSystemTime(Date.UTC(2026, 11, 1, 21, 0));
    await service.saveProgress("reader", copy?.id ?? "", {
      pageNumber: 7,
      fraction: null,
      isFinished: false,
    });
    await service.saveBookmark("reader", "mark-on-copy", {
      chapterId: copy?.id ?? "",
      pageNumber: 7,
      fraction: null,
      pageShown: null,
      excerpt: null,
      picture: null,
    });

    await service.regroup("books", {
      path: "/books/Dune/CD2/01.epub",
      from: "/books/Dune/CD2",
      to: DUNE.path,
    });

    expect(
      (await service.readProgress("reader", into)).map(({ chapterId, pageNumber }) => ({
        chapterId,
        pageNumber,
      })),
    ).toEqual([{ chapterId: kept?.id, pageNumber: 7 }]);
    expect((await service.readBookmarks("reader", into)).map((mark) => mark.id)).toEqual([
      "mark-on-copy",
    ]);
    await expect(service.read(from)).resolves.toBeNull();
  });

  it("lets an older place on a disc go at once, rather than leave it pointing into another book", async () => {
    const { service } = await aShelf();
    const into = (await service.upsertBook(DUNE)) ?? "";
    const from = (await service.upsertBook({ ...DUNE, path: "/books/Dune/CD2" })) ?? "";

    await service.upsertChapter("books", chapterOf("/books/Dune/CD1/01.mp3", 1001, "mp3"));
    await service.upsertChapter("books", {
      ...chapterOf("/books/Dune/CD2/01.mp3", 2001, "mp3"),
      bookPath: "/books/Dune/CD2",
    });
    await service.upsertChapter("books", {
      ...chapterOf("/books/Dune/CD2/02.mp3", 2002, "mp3"),
      bookPath: "/books/Dune/CD2",
    });

    const [first] = (await service.read(into))?.chapters ?? [];
    const [moving] = (await service.read(from))?.chapters ?? [];

    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(Date.UTC(2026, 11, 1, 20, 0));
    await service.saveListening("reader", from, {
      chapterId: moving?.id ?? "",
      positionSeconds: 90,
      isFinished: false,
    });
    vi.setSystemTime(Date.UTC(2026, 11, 1, 21, 0));
    await service.saveListening("reader", into, {
      chapterId: first?.id ?? "",
      positionSeconds: 30,
      isFinished: false,
    });
    await service.regroup("books", {
      path: "/books/Dune/CD2/01.mp3",
      from: "/books/Dune/CD2",
      to: DUNE.path,
    });

    expect((await service.read(from))?.chapters).toHaveLength(1);
    await expect(service.readListening("reader", from)).resolves.toBeNull();
    await expect(service.readListening("reader", into)).resolves.toMatchObject({
      chapterId: first?.id,
      positionSeconds: 30,
    });
  });

  it("lets nobody reach a book in a library they were refused, nor a chapter through another book", async () => {
    const { db, service } = await aShelf();
    const dune = (await service.upsertBook(DUNE)) ?? "";
    const emma = (await service.upsertBook({ ...DUNE, path: "/books/Emma", title: "Emma" })) ?? "";

    await service.upsertChapter("books", chapterOf("/books/Dune/1.epub", 1));
    await service.upsertChapter("books", {
      ...chapterOf("/books/Emma/1.epub", 1),
      bookPath: "/books/Emma",
    });

    const chapterId = (await service.read(dune))?.chapters[0]?.id ?? "";

    await expect(service.canReach(ADA, dune, chapterId)).resolves.toBe(true);
    await expect(service.canReach(ADA, emma, chapterId)).resolves.toBe(false);
    await expect(service.canReach(null, emma, chapterId)).resolves.toBe(false);

    await db.insert(libraryBlock).values({ userId: "ada", libraryId: "books" });

    await expect(service.canReach(ADA, dune)).resolves.toBe(false);
    await expect(service.canReach(ADA, dune, chapterId)).resolves.toBe(false);
    await expect(service.canReach(null, dune, chapterId)).resolves.toBe(true);
  });

  it("leaves books somebody may no longer see out of what they are reading and listening to", async () => {
    const { db, service } = await aShelf();

    await db.insert(library).values({ id: "more", name: "More", kind: "books", path: "/more" });

    const ids: string[] = [];

    for (const libraryId of ["books", "more"]) {
      const path = `/${libraryId}/Dune`;
      const id = (await service.upsertBook({ ...DUNE, libraryId, path })) ?? "";

      await service.upsertChapter(libraryId, {
        ...chapterOf(`${path}/1.epub`, 1),
        bookPath: path,
      });
      await service.upsertChapter(libraryId, {
        ...chapterOf(`${path}/2.mp3`, 2, "mp3"),
        bookPath: path,
      });

      const [text, audio] = (await service.read(id))?.chapters ?? [];

      await service.saveProgress("reader", text?.id ?? "", {
        pageNumber: 5,
        fraction: null,
        isFinished: false,
      });
      await service.saveListening("reader", id, {
        chapterId: audio?.id ?? "",
        positionSeconds: 30,
        isFinished: false,
      });
      ids.push(id);
    }

    await expect(service.listReading(ADA, "reader", 10)).resolves.toHaveLength(2);
    await expect(service.listListening(ADA, "reader", 10)).resolves.toHaveLength(2);

    await db.insert(libraryBlock).values({ userId: "ada", libraryId: "books" });

    const reading = await service.listReading(ADA, "reader", 10);
    const listening = await service.listListening(ADA, "reader", 10);

    expect(reading.map((one) => one.book.id)).toEqual([ids[1]]);
    expect(listening.map((one) => one.book.id)).toEqual([ids[1]]);
  });
});
