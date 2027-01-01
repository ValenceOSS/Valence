import { randomUUID } from "node:crypto";
import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { basename, join, relative, sep } from "node:path";
import { contentsOfBook } from "@ValenceCore/books/contentsOfBook";
import { AudiobookMatchStateSchema } from "@ValenceContracts/schemas/AudiobookMatch";
import { asinOfPath } from "@ValenceServer/books/matching/asinOfPath";
import { fieldsIn } from "@ValenceServer/books/matching/fieldsIn";
import { matchSourceOf } from "@ValenceServer/books/matching/matchSourceOf";
import { chaptersAcross } from "@ValenceServer/chapters/chaptersAcross";
import { chooseBookChapters } from "@ValenceServer/chapters/chooseBookChapters";
import { KeptEditsSchema } from "@ValenceServer/chapters/KeptEditsSchema";
import { KeptFoundSchema } from "@ValenceServer/chapters/KeptFoundSchema";
import type { AudiobookField, AudiobookMatchState } from "@ValenceContracts/schemas/AudiobookMatch";
import type { AudiobookFound } from "@ValenceServer/books/matching/AudiobookFound";
import type { MatchedChapter } from "@ValenceServer/books/matching/MatchedChapter";
import type { BookMatchSubject } from "@ValenceServer/books/matching/BookMatchSubject";
import type { BookTextLine } from "@ValenceContracts/schemas/BookText";
import { KeptBookTextSchema } from "@ValenceServer/books/KeptBookText";
import type { KeptBookText } from "@ValenceServer/books/KeptBookText";
import { readBookText } from "@ValenceServer/books/readBookText";
import { linesOf } from "@ValenceServer/books/linesOf";
import type { BookTextPart } from "@ValenceServer/books/BookTextPart";
import {
  and,
  asc,
  count,
  desc,
  eq,
  inArray,
  isNull,
  lt,
  max,
  notExists,
  notInArray,
  sql,
} from "drizzle-orm";
import {
  book,
  bookChapter,
  favourite,
  library,
  listeningProgress,
  rating,
  readingBookmark,
  readingProgress,
  share,
} from "@ValenceServer/db/Schema";
import { z } from "zod";
import { countAffected } from "@ValenceDatabase/countAffected";
import { countWhere } from "@ValenceDatabase/countWhere";
import { upsert } from "@ValenceDatabase/upsert";
import { JsonValueSchema } from "@ValenceContracts/schemas/JsonValue";
import { chapterHeardAt } from "@ValenceServer/books/chapterHeardAt";
import {
  AUDIOBOOK_FORMATS,
  BookFormatSchema,
  BookLayoutSchema,
  ChapterMarkSchema,
  ReadingDirectionSchema,
  isAudiobookFormat,
} from "@ValenceContracts/schemas/Book";
import { createBookPageCache } from "@ValenceServer/books/createBookPageCache";
import { drawBookCover } from "@ValenceServer/books/drawBookCover";
import { isSameBook } from "@ValenceServer/books/isSameBook";
import { readFolderArt } from "@ValenceServer/books/readFolderArt";
import { openBookFile } from "@ValenceServer/books/openBookFile";
import type { AnyValenceDatabase } from "@ValenceServer/db/AnyValenceDatabase";
import type { ChapterShelf, ComicChapters } from "@ValenceServer/books/createChapterNamer";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";
import type {
  Book,
  BookChapter,
  BookContents,
  BookDetail,
  BookFormat,
  BookListening,
  BookReading,
  Bookmark,
  ListeningProgress,
  ReadingProgress,
  SaveBookmark,
  SaveListeningProgress,
  SaveReadingProgress,
} from "@ValenceContracts/schemas/Book";
import type { BookPageBytes } from "@ValenceServer/books/BookFile";
import type { BookMatching } from "@ValenceServer/books/BookMatching";
import type { OpenLibraryBook } from "@ValenceServer/requests/openLibrary/OpenLibraryBook";
import type { BookStore } from "@ValenceServer/books/scanBookLibrary";
import { booksVisibleToViewer } from "@ValenceServer/visibility/booksVisibleToViewer";
import type { Viewer } from "@ValenceServer/visibility/Viewer";
import { booksAnsweringSearch } from "@ValenceServer/books/booksAnsweringSearch";

const FIND_LIMIT = 500;

const TriedSchema = z.array(z.string());

const COVER_WIDTH = 640;

type BookQuery = {
  libraryId?: string;
  ids?: readonly string[];
  search?: string;
  limit?: number;
};

const BOOK_TEXT_VERSION = 2;

const TEXTS_HELD = 4;

/**
 * The whole numbers from one up to, but not including, another.
 *
 * @param from - The first.
 * @param to - Where they stop.
 * @returns Them, in order.
 */
const range = (from: number, to: number): number[] =>
  Array.from({ length: Math.max(to - from, 0) }, (_, at) => from + at);

type BookService = BookStore &
  ChapterShelf & {
    setAside: NonNullable<BookStore["setAside"]>;
    markFound: NonNullable<BookStore["markFound"]>;
    listMissingSince: NonNullable<BookStore["listMissingSince"]>;
    find: (viewer: Viewer, query: BookQuery) => Promise<Book[]>;
    canReach: (viewer: Viewer | null, bookId: string, chapterId?: string) => Promise<boolean>;
    read: (bookId: string) => Promise<BookDetail | null>;
    readPage: (chapterId: string, page: number, width?: number) => Promise<BookPageBytes | null>;
    readContents: (chapterId: string) => Promise<BookContents | null>;
    readDocument: (
      chapterId: string,
      part: number,
      addressFor: (href: string) => string,
    ) => Promise<string | null>;
    readResource: (chapterId: string, href: string) => Promise<BookPageBytes | null>;
    readText: (
      chapterId: string,
      from: number,
      isWithHtml: boolean,
      addressFor: (href: string) => string,
    ) => Promise<AsyncIterable<BookTextLine> | null>;
    readCover: (bookId: string) => Promise<BookPageBytes | null>;
    saveProgress: (
      profileId: string,
      chapterId: string,
      where: SaveReadingProgress,
    ) => Promise<boolean>;
    readProgress: (profileId: string, bookId: string) => Promise<ReadingProgress[]>;
    listReading: (viewer: Viewer, profileId: string, limit: number) => Promise<BookReading[]>;
    forgetReading: (profileId: string, bookId?: string) => Promise<void>;
    readBookmarks: (profileId: string, bookId: string) => Promise<Bookmark[]>;
    saveBookmark: (profileId: string, bookmarkId: string, where: SaveBookmark) => Promise<boolean>;
    forgetBookmark: (profileId: string, bookmarkId: string) => Promise<void>;
    readChapterFile: (chapterId: string) => Promise<{ path: string; format: BookFormat } | null>;
    saveListening: (
      profileId: string,
      bookId: string,
      where: SaveListeningProgress,
    ) => Promise<boolean>;
    readListening: (profileId: string, bookId: string) => Promise<ListeningProgress | null>;
    listListening: (viewer: Viewer, profileId: string, limit: number) => Promise<BookListening[]>;
    forgetListening: (profileId: string, bookId?: string) => Promise<void>;
    searchMatches: (query: string) => Promise<OpenLibraryBook[]>;
    correct: (bookId: string, openLibraryId: number) => Promise<boolean>;
    forgetCorrection: (bookId: string) => Promise<boolean>;
    readMatchSubject: (bookId: string) => Promise<BookMatchSubject | null>;
    applyAudiobookMatch: (
      bookId: string,
      found: AudiobookFound,
      choice: {
        fields: readonly AudiobookField[];
        cover: Uint8Array | null;
        chapters: readonly MatchedChapter[] | null;
      },
    ) => Promise<boolean>;
    setMatchState: (bookId: string, state: AudiobookMatchState | null) => Promise<boolean>;
    matchCovers: (libraryId?: string) => Promise<number>;
  };

const NamesSchema = z.array(z.string()).nullable().catch(null);

const MarksSchema = z.array(ChapterMarkSchema).catch([]);

/**
 * Reads a list of names out of whatever the database gave back for a JSON column.
 *
 * A JSON column is whatever was put in it, which is not a thing the database will vouch for, so it
 * is read through a schema rather than trusted to be what it was when it was written.
 *
 * @param held - What was stored.
 * @returns The names, or nothing where what was stored was not a list of them.
 */
const namesIn = (held: JsonValue): string[] | null => NamesSchema.parse(held);

/**
 * A book's chapters with the ones everybody should see laid over its audio files, its other files
 * left as they are.
 *
 * @param chapters - The book's files, in order.
 * @param kept - Every set of chapters the database keeps for the book.
 * @param kept.title - What the book is called.
 * @param kept.seriesName - The series it belongs to.
 * @param kept.matchedChapters - The ones a match gave it.
 * @param kept.foundChapters - The ones Valence found.
 * @param kept.chapterEdits - What an administrator typed or chose.
 * @param prefersFound - Whether the server prefers found titles to the files' own.
 * @returns The files, with those chapters in their audio.
 */
const withChosenChapters = <
  Chapter extends Pick<BookChapter, "title" | "durationSeconds" | "marks"> & { format: BookFormat },
>(
  chapters: readonly Chapter[],
  kept: Pick<
    typeof book.$inferSelect,
    "title" | "seriesName" | "matchedChapters" | "foundChapters" | "chapterEdits"
  >,
  prefersFound: boolean,
): Chapter[] => {
  const heard = chooseBookChapters(
    chapters.filter((chapter) => isAudiobookFormat(chapter.format)),
    {
      matched: MarksSchema.parse(JsonValueSchema.catch(null).parse(kept.matchedChapters ?? null)),
      found: KeptFoundSchema.parse(kept.foundChapters),
      edits: KeptEditsSchema.parse(kept.chapterEdits),
      bookNames: [kept.title, ...(kept.seriesName === null ? [] : [kept.seriesName])],
      prefersFound,
    },
  );
  let next = 0;

  return chapters.map((chapter) => {
    if (!isAudiobookFormat(chapter.format)) {
      return chapter;
    }

    next += 1;

    return heard[next - 1] ?? chapter;
  });
};

/**
 * A book as a shelf shows it, from its row and what its chapters add up to. One whose chapters
 * are all listened to is an audiobook, whatever it was stored as: a scan never turns a book back
 * into one, since an ebook beside its audiobook keeps the ebook's layout, so a book whose text was
 * taken away, as an audiobooks library leaves an ebook out, would otherwise go on being drawn as a
 * book to read.
 *
 * @param row - The book as stored.
 * @param chapterCount - How many chapters are in it.
 * @param heardCount - How many of those are listened to rather than read.
 * @param sizeBytes - How big its chapters' files are together.
 * @returns The book.
 */
const toBook = (
  row: typeof book.$inferSelect,
  chapterCount: number,
  heardCount: number,
  sizeBytes: number,
): Book => ({
  id: row.id,
  libraryId: row.libraryId,
  title: row.title,
  layout:
    chapterCount > 0 && heardCount === chapterCount
      ? "audio"
      : BookLayoutSchema.catch("fixed").parse(row.layout),
  direction: ReadingDirectionSchema.catch("leftToRight").parse(row.direction),
  year: row.year,
  overview: row.overview,
  genres: namesIn(JsonValueSchema.catch(null).parse(row.genres ?? null)),
  authors: namesIn(JsonValueSchema.catch(null).parse(row.authors ?? null)),
  rating: row.rating,
  posterUrl: row.posterUrl,
  hasCover: chapterCount > 0,
  chapterCount,
  sizeBytes,
  hasText: chapterCount > heardCount,
  hasAudio: heardCount > 0,
  series: row.seriesName === null ? null : { name: row.seriesName, position: row.seriesPosition },
  narrators: namesIn(JsonValueSchema.catch(null).parse(row.narrators ?? null)),
  subtitle: row.subtitle,
  publisher: row.publisher,
  language: row.language,
  isAbridged: row.isAbridged,
  match: {
    state: AudiobookMatchStateSchema.nullable().catch(null).parse(row.matchState),
    source: matchSourceOf(row.externalId),
  },
  addedAt: row.addedAt.toISOString(),
  updatedAt: row.updatedAt.toISOString(),
});

/**
 * The shelf: what is on it, what is inside each thing on it, and where everybody is up to.
 *
 * Pages are kept once they have been drawn, under `books/` beside the artwork, and the job that
 * tidies the artwork away tidies these too. A cover is drawn at the width a rail shows it, rather
 * than as the megabytes of first page it is.
 *
 * A book whose file names it wrongly can be told what it really is, from Open Library: its title,
 * authors, year, description and cover are taken from there and kept, and a scan leaves them alone
 * until the correction is forgotten, when the file's own say comes back with the next scan.
 *
 * Every other book is looked for on Open Library by its title and author once, and where it is
 * surely the same book its cover there is kept and shown instead of the one in the file.
 *
 * @param db - The database.
 * @param cacheDir - Where pages are kept once they have been read.
 * @param matching - How to search Open Library and read a work and its cover from it, for telling a
 *   book what it really is.
 * @param prefersFound - Whether chapter titles Valence found are used over the files' own.
 * @returns The service, which the scan writes through and the routes read through.
 */
const createDatabaseBookService = (
  db: AnyValenceDatabase,
  cacheDir: string,
  matching: BookMatching | null = null,
  prefersFound: () => Promise<boolean> = () => Promise.resolve(false),
): BookService => {
  const chosenCovers = join(cacheDir, "book-covers");

  /**
   * Where the cover chosen for a corrected book is kept.
   *
   * @param bookId - The book.
   * @returns The file.
   */
  const chosenCoverOf = (bookId: string): string => join(chosenCovers, `${bookId}.webp`);

  const foundCovers = join(cacheDir, "book-covers-found");
  const triedFile = join(foundCovers, "tried.json");
  const matchingNow = new Set<string>();

  /**
   * Where the cover Open Library has for a book is kept, once it has been matched there.
   *
   * @param bookId - The book.
   * @returns The file.
   */
  const foundCoverOf = (bookId: string): string => join(foundCovers, `${bookId}.webp`);

  /**
   * The books already looked for on Open Library, so a book with no match is not asked about again
   * every scan.
   *
   * @returns Their ids.
   */
  const readTried = async (): Promise<Set<string>> => {
    const held = await readFile(triedFile, "utf8").catch(() => null);
    const read = TriedSchema.safeParse(held === null ? [] : JSON.parse(held));

    return new Set(read.success ? read.data : []);
  };

  const chapterFor = async (chapterId: string) => {
    const [found] = await db
      .select({
        id: bookChapter.id,
        path: bookChapter.path,
        bookId: bookChapter.bookId,
        format: bookChapter.format,
      })
      .from(bookChapter)
      .where(and(eq(bookChapter.id, chapterId), isNull(bookChapter.missingSince)))
      .limit(1);

    return found ?? null;
  };

  const texts = join(cacheDir, "book-text");
  const textsHeld = new Map<string, KeptBookText>();

  /**
   * What was kept of a book's text, where it was kept from the file as it is now.
   *
   * @param chapterId - The book's file.
   * @param stamp - The file's size and when it last changed.
   * @returns The text, or nothing where none was kept or the file has changed since.
   */
  const keptTextOf = async (chapterId: string, stamp: string): Promise<KeptBookText | null> => {
    const held = textsHeld.get(chapterId);

    if (held !== undefined) {
      return held.stamp === stamp ? held : null;
    }

    const read = await readFile(join(texts, `${chapterId}.json`), "utf8").catch(() => null);
    const kept = read === null ? null : KeptBookTextSchema.safeParse(JSON.parse(read));

    return kept?.success === true &&
      kept.data.stamp === stamp &&
      kept.data.version === BOOK_TEXT_VERSION
      ? kept.data
      : null;
  };

  /**
   * Keeps a book's text, in memory for the few books read most lately and on disk for every one.
   *
   * @param chapterId - The book's file.
   * @param kept - The text.
   */
  const keepText = async (chapterId: string, kept: KeptBookText): Promise<void> => {
    textsHeld.delete(chapterId);
    textsHeld.set(chapterId, kept);

    for (const [oldest] of textsHeld) {
      if (textsHeld.size <= TEXTS_HELD) {
        break;
      }

      textsHeld.delete(oldest);
    }

    await mkdir(texts, { recursive: true });
    await writeFile(join(texts, `${chapterId}.json`), JSON.stringify(kept)).catch(() => undefined);
  };

  const pageOf = createBookPageCache({
    directory: join(cacheDir, "books"),
    openPage: async (chapterId, page) => {
      const chapter = await chapterFor(chapterId);
      const opened = chapter === null ? null : await openBookFile(chapter.path).catch(() => null);

      return opened === null || opened.layout !== "fixed" ? null : opened.readPage(page);
    },
  });

  /**
   * The chapters of a library kept at some paths, by their ids.
   *
   * @param libraryId - The library.
   * @param paths - Where their files were.
   * @returns Their ids.
   */
  const chaptersAt = async (libraryId: string, paths: string[]): Promise<string[]> =>
    paths.length === 0
      ? []
      : (
          await db
            .select({ id: bookChapter.id })
            .from(bookChapter)
            .innerJoin(book, eq(book.id, bookChapter.bookId))
            .where(and(eq(book.libraryId, libraryId), inArray(bookChapter.path, paths)))
        ).map((row) => row.id);

  const service: BookService = {
    listStored: async (libraryId) => {
      const rows = await db
        .select({
          path: bookChapter.path,
          sizeBytes: bookChapter.sizeBytes,
          modifiedAtMs: bookChapter.modifiedAtMs,
          missingSince: bookChapter.missingSince,
          bookPath: book.path,
        })
        .from(bookChapter)
        .innerJoin(book, eq(book.id, bookChapter.bookId))
        .where(eq(book.libraryId, libraryId));

      return rows;
    },

    setAside: async (libraryId, paths, now) => {
      const owned = await chaptersAt(libraryId, paths);

      if (owned.length > 0) {
        await db
          .update(bookChapter)
          .set({ missingSince: now })
          .where(and(inArray(bookChapter.id, owned), isNull(bookChapter.missingSince)));
      }
    },

    markFound: async (libraryId, paths) => {
      const owned = await chaptersAt(libraryId, paths);

      if (owned.length > 0) {
        await db
          .update(bookChapter)
          .set({ missingSince: null })
          .where(inArray(bookChapter.id, owned));
      }
    },

    listMissingSince: async (libraryId, before) => {
      const rows = await db
        .select({ path: bookChapter.path })
        .from(bookChapter)
        .innerJoin(book, eq(book.id, bookChapter.bookId))
        .where(and(eq(book.libraryId, libraryId), lt(bookChapter.missingSince, before)));

      return rows.map((row) => row.path);
    },

    upsertBook: async (row) => {
      const [held] = await db
        .select({ isCorrected: book.isCorrected, keptFields: book.keptFields })
        .from(book)
        .where(and(eq(book.libraryId, row.libraryId), eq(book.path, row.path)))
        .limit(1);
      const kept = fieldsIn(JsonValueSchema.catch(null).parse(held?.keptFields ?? null));
      const keeps = (field: AudiobookField) =>
        kept.has(field) ||
        (held?.isCorrected === true &&
          (field === "title" || field === "year" || field === "authors" || field === "overview"));

      await upsert(db, book, {
        values: [
          {
            id: randomUUID(),
            libraryId: row.libraryId,
            path: row.path,
            title: row.title,
            layout: row.layout,
            direction: row.direction,
            year: row.year,
            authors: row.authors.length === 0 ? null : row.authors,
            overview: row.overview,
            seriesName: row.series?.name ?? null,
            seriesPosition: row.series?.position ?? null,
            narrators: (row.narrators ?? []).length === 0 ? null : (row.narrators ?? null),
          },
        ],
        target: [book.libraryId, book.path],
        set: {
          ...(keeps("title") ? {} : { title: row.title }),
          ...(row.layout === "audio" ? {} : { layout: row.layout, direction: row.direction }),
          ...(keeps("year") ? {} : { year: row.year }),
          ...(keeps("series")
            ? {}
            : {
                seriesName: row.series?.name ?? null,
                seriesPosition: row.series?.position ?? null,
              }),
          ...((row.narrators ?? []).length === 0 || keeps("narrators")
            ? {}
            : { narrators: row.narrators ?? null }),
          updatedAt: new Date(),
          ...(row.authors.length === 0 || keeps("authors") ? {} : { authors: row.authors }),
          ...(row.overview === null || keeps("overview") ? {} : { overview: row.overview }),
        },
      });

      const [saved] = await db
        .select({ id: book.id })
        .from(book)
        .where(and(eq(book.libraryId, row.libraryId), eq(book.path, row.path)))
        .limit(1);

      return saved?.id ?? null;
    },

    upsertChapter: async (libraryId, row) => {
      const [owner] = await db
        .select({ id: book.id })
        .from(book)
        .where(and(eq(book.libraryId, libraryId), eq(book.path, row.bookPath)))
        .limit(1);

      if (owner === undefined) {
        return;
      }

      await upsert(db, bookChapter, {
        values: [
          {
            id: randomUUID(),
            bookId: owner.id,
            path: row.path,
            number: row.number,
            title: row.title,
            format: row.format,
            pageCount: row.pageCount,
            durationSeconds: row.durationSeconds,
            marks: row.marks.length === 0 ? null : row.marks,
            sizeBytes: row.sizeBytes,
            modifiedAtMs: row.modifiedAtMs,
          },
        ],
        target: [bookChapter.bookId, bookChapter.path],
        set: {
          number: row.number,
          title: row.title,
          format: row.format,
          pageCount: row.pageCount,
          durationSeconds: row.durationSeconds,
          marks: row.marks.length === 0 ? null : row.marks,
          sizeBytes: row.sizeBytes,
          modifiedAtMs: row.modifiedAtMs,
        },
      });
    },

    removeByPaths: async (libraryId, paths) => {
      if (paths.length === 0) {
        return 0;
      }

      const owned = await db
        .select({ id: bookChapter.id })
        .from(bookChapter)
        .innerJoin(book, eq(book.id, bookChapter.bookId))
        .where(and(eq(book.libraryId, libraryId), inArray(bookChapter.path, paths)));

      if (owned.length === 0) {
        return 0;
      }

      await db.delete(bookChapter).where(
        inArray(
          bookChapter.id,
          owned.map((row) => row.id),
        ),
      );

      return owned.length;
    },

    regroup: async (libraryId, { path, from, to }) => {
      await db.transaction(async (moving) => {
        const bookAt = async (at: string) =>
          (
            await moving
              .select({ id: book.id })
              .from(book)
              .where(and(eq(book.libraryId, libraryId), eq(book.path, at)))
              .limit(1)
          ).at(0);
        const source = await bookAt(from);

        if (source === undefined) {
          return;
        }

        const target = await bookAt(to);

        if (target === undefined) {
          await moving.update(book).set({ path: to }).where(eq(book.id, source.id));
          await moving
            .update(bookChapter)
            .set({ modifiedAtMs: 0 })
            .where(eq(bookChapter.bookId, source.id));

          return;
        }

        const [chapter] = await moving
          .select({ id: bookChapter.id })
          .from(bookChapter)
          .where(and(eq(bookChapter.bookId, source.id), eq(bookChapter.path, path)))
          .limit(1);

        const [twin] =
          chapter === undefined
            ? []
            : await moving
                .select({ id: bookChapter.id })
                .from(bookChapter)
                .where(and(eq(bookChapter.bookId, target.id), eq(bookChapter.path, path)))
                .limit(1);

        if (chapter !== undefined) {
          const into = twin?.id ?? chapter.id;
          const reads = await moving
            .select({
              id: readingProgress.id,
              profileId: readingProgress.profileId,
              updatedAt: readingProgress.updatedAt,
            })
            .from(readingProgress)
            .where(eq(readingProgress.chapterId, chapter.id));
          const readThere =
            twin === undefined || reads.length === 0
              ? []
              : await moving
                  .select({
                    id: readingProgress.id,
                    profileId: readingProgress.profileId,
                    updatedAt: readingProgress.updatedAt,
                  })
                  .from(readingProgress)
                  .where(eq(readingProgress.chapterId, twin.id));
          const places = await moving
            .select({
              id: listeningProgress.id,
              profileId: listeningProgress.profileId,
              updatedAt: listeningProgress.updatedAt,
            })
            .from(listeningProgress)
            .where(eq(listeningProgress.chapterId, chapter.id));
          const held =
            places.length === 0
              ? []
              : await moving
                  .select({
                    id: listeningProgress.id,
                    profileId: listeningProgress.profileId,
                    updatedAt: listeningProgress.updatedAt,
                  })
                  .from(listeningProgress)
                  .where(
                    and(
                      eq(listeningProgress.bookId, target.id),
                      inArray(
                        listeningProgress.profileId,
                        places.map((place) => place.profileId),
                      ),
                    ),
                  );
          await moving
            .update(bookChapter)
            .set(twin === undefined ? { bookId: target.id, modifiedAtMs: 0 } : { modifiedAtMs: 0 })
            .where(eq(bookChapter.id, into));

          for (const read of reads) {
            const there = readThere.find((one) => one.profileId === read.profileId);

            if (there !== undefined && there.updatedAt >= read.updatedAt) {
              continue;
            }

            if (there !== undefined) {
              await moving.delete(readingProgress).where(eq(readingProgress.id, there.id));
            }

            await moving
              .update(readingProgress)
              .set({ bookId: target.id, chapterId: into })
              .where(eq(readingProgress.id, read.id));
          }

          await moving
            .update(readingBookmark)
            .set({ bookId: target.id, chapterId: into })
            .where(eq(readingBookmark.chapterId, chapter.id));

          for (const place of places) {
            const there = held.find((one) => one.profileId === place.profileId);

            if (there !== undefined && there.updatedAt >= place.updatedAt) {
              await moving.delete(listeningProgress).where(eq(listeningProgress.id, place.id));
              continue;
            }

            if (there !== undefined) {
              await moving.delete(listeningProgress).where(eq(listeningProgress.id, there.id));
            }

            await moving
              .update(listeningProgress)
              .set({ bookId: target.id, chapterId: into })
              .where(eq(listeningProgress.id, place.id));
          }

          if (twin !== undefined) {
            await moving.delete(bookChapter).where(eq(bookChapter.id, chapter.id));
          }
        }

        const [left] = await moving
          .select({ id: bookChapter.id })
          .from(bookChapter)
          .where(eq(bookChapter.bookId, source.id))
          .limit(1);

        if (left === undefined) {
          const keepers = await moving
            .select({ profileId: favourite.profileId })
            .from(favourite)
            .where(eq(favourite.bookId, target.id));
          const marks = await moving
            .select({ id: rating.id, profileId: rating.profileId, updatedAt: rating.updatedAt })
            .from(rating)
            .where(inArray(rating.bookId, [source.id, target.id]));

          await moving.update(share).set({ bookId: target.id }).where(eq(share.bookId, source.id));
          await moving
            .update(favourite)
            .set({ bookId: target.id })
            .where(
              and(
                eq(favourite.bookId, source.id),
                keepers.length === 0
                  ? undefined
                  : notInArray(
                      favourite.profileId,
                      keepers.map((keeper) => keeper.profileId),
                    ),
              ),
            );

          for (const mark of marks) {
            const [latest] = marks
              .filter((one) => one.profileId === mark.profileId)
              .toSorted((one, other) => other.updatedAt.getTime() - one.updatedAt.getTime());

            if (latest?.id !== mark.id) {
              await moving.delete(rating).where(eq(rating.id, mark.id));
            }
          }

          await moving
            .update(rating)
            .set({ bookId: target.id })
            .where(eq(rating.bookId, source.id));
          await moving.delete(book).where(eq(book.id, source.id));
        }
      });
    },

    markScanned: async (libraryId) => {
      await db
        .delete(book)
        .where(
          and(
            eq(book.libraryId, libraryId),
            notExists(
              db
                .select({ id: bookChapter.id })
                .from(bookChapter)
                .where(eq(bookChapter.bookId, book.id)),
            ),
          ),
        );
      await db.update(library).set({ lastScannedAt: new Date() }).where(eq(library.id, libraryId));
    },

    listComicChapters: async (libraryId) => {
      const rows = await db
        .select({
          bookId: book.id,
          bookTitle: book.title,
          seriesName: book.seriesName,
          id: bookChapter.id,
          number: bookChapter.number,
          title: bookChapter.title,
        })
        .from(bookChapter)
        .innerJoin(book, eq(book.id, bookChapter.bookId))
        .where(and(eq(book.libraryId, libraryId), eq(book.layout, "fixed")))
        .orderBy(asc(book.id), asc(bookChapter.number));
      const byBook = new Map<string, ComicChapters>();

      for (const row of rows) {
        const held = byBook.get(row.bookId) ?? {
          title: row.bookTitle,
          seriesName: row.seriesName,
          chapters: [],
        };

        held.chapters.push({ id: row.id, number: row.number, title: row.title });
        byBook.set(row.bookId, held);
      }

      return [...byBook.values()];
    },

    renameChapter: async (chapterId, title) => {
      await db.update(bookChapter).set({ title }).where(eq(bookChapter.id, chapterId));
    },

    find: async (viewer, { libraryId, ids, search, limit = FIND_LIMIT }) => {
      if (ids?.length === 0) {
        return [];
      }

      const wanted = search?.trim() ?? "";
      const inScope = and(
        libraryId === undefined ? undefined : eq(book.libraryId, libraryId),
        ids === undefined ? undefined : inArray(book.id, [...ids]),
        booksVisibleToViewer(db, viewer),
      );
      const answering =
        wanted === ""
          ? null
          : booksAnsweringSearch(
              (
                await db
                  .select({
                    id: book.id,
                    title: book.title,
                    subtitle: book.subtitle,
                    seriesName: book.seriesName,
                    authors: book.authors,
                    narrators: book.narrators,
                    overview: book.overview,
                  })
                  .from(book)
                  .where(inScope)
                  .orderBy(asc(book.title))
              ).map((row) => ({
                ...row,
                authors: namesIn(JsonValueSchema.catch(null).parse(row.authors ?? null)),
                narrators: namesIn(JsonValueSchema.catch(null).parse(row.narrators ?? null)),
              })),
              wanted,
              limit,
            );

      if (answering?.length === 0) {
        return [];
      }

      const found = await db
        .select()
        .from(book)
        .where(and(inScope, answering === null ? undefined : inArray(book.id, answering)))
        .orderBy(asc(book.title))
        .limit(limit);
      const rows =
        answering === null
          ? found
          : found.toSorted((one, other) => answering.indexOf(one.id) - answering.indexOf(other.id));

      const counted =
        rows.length === 0
          ? []
          : await db
              .select({
                bookId: bookChapter.bookId,
                count: count(),
                heard: countWhere(inArray(bookChapter.format, [...AUDIOBOOK_FORMATS])),
                bytes: sql<number>`coalesce(sum(${bookChapter.sizeBytes}), 0)`.mapWith(Number),
              })
              .from(bookChapter)
              .where(
                and(
                  inArray(
                    bookChapter.bookId,
                    rows.map((row) => row.id),
                  ),
                  isNull(bookChapter.missingSince),
                ),
              )
              .groupBy(bookChapter.bookId);

      const howMany = new Map(counted.map((row) => [row.bookId, row]));

      return rows.map((row) =>
        toBook(
          row,
          howMany.get(row.id)?.count ?? 0,
          howMany.get(row.id)?.heard ?? 0,
          howMany.get(row.id)?.bytes ?? 0,
        ),
      );
    },

    canReach: async (viewer, bookId, chapterId) => {
      if (chapterId !== undefined) {
        const chapter = await chapterFor(chapterId);

        if (chapter === null || chapter.bookId !== bookId) {
          return false;
        }
      }

      if (viewer === null) {
        return true;
      }

      const [found] = await db
        .select({ id: book.id })
        .from(book)
        .where(and(eq(book.id, bookId), booksVisibleToViewer(db, viewer)))
        .limit(1);

      return found !== undefined;
    },

    read: async (bookId) => {
      const [row] = await db.select().from(book).where(eq(book.id, bookId)).limit(1);

      if (row === undefined) {
        return null;
      }

      const chapters = await db
        .select()
        .from(bookChapter)
        .where(and(eq(bookChapter.bookId, bookId), isNull(bookChapter.missingSince)))
        .orderBy(asc(bookChapter.number));

      if (chapters.length === 0) {
        return null;
      }

      return {
        book: toBook(
          row,
          chapters.length,
          chapters.filter((chapter) =>
            isAudiobookFormat(BookFormatSchema.catch("cbz").parse(chapter.format)),
          ).length,
          chapters.reduce((sum, chapter) => sum + chapter.sizeBytes, 0),
        ),
        chapters: withChosenChapters(
          chapters.map((chapter) => ({
            id: chapter.id,
            bookId: chapter.bookId,
            number: chapter.number,
            title: chapter.title,
            format: BookFormatSchema.catch("cbz").parse(chapter.format),
            pageCount: chapter.pageCount,
            durationSeconds: chapter.durationSeconds,
            marks: MarksSchema.parse(JsonValueSchema.catch(null).parse(chapter.marks ?? null)),
            addedAt: chapter.addedAt.toISOString(),
          })),
          row,
          await prefersFound(),
        ),
      };
    },

    readPage: pageOf,

    readContents: async (chapterId) => {
      const chapter = await chapterFor(chapterId);
      const opened = chapter === null ? null : await openBookFile(chapter.path).catch(() => null);

      return opened === null || opened.layout !== "reflow"
        ? null
        : {
            parts: opened.spine.map((part) => ({ size: part.size })),
            contents: await opened.readContents(),
          };
    },

    readDocument: async (chapterId, part, addressFor) => {
      const chapter = await chapterFor(chapterId);
      const opened =
        chapter === null ? null : await openBookFile(chapter.path, addressFor).catch(() => null);

      return opened === null || opened.layout !== "reflow" ? null : opened.readDocument(part);
    },

    readResource: async (chapterId, href) => {
      const chapter = await chapterFor(chapterId);
      const opened = chapter === null ? null : await openBookFile(chapter.path).catch(() => null);

      return opened === null || opened.layout !== "reflow" ? null : opened.readResource(href);
    },

    readText: async (chapterId, from, isWithHtml, addressFor) => {
      const chapter = await chapterFor(chapterId);
      const found = chapter === null ? null : await stat(chapter.path).catch(() => null);

      if (chapter === null || found === null) {
        return null;
      }

      const stamp = `${found.size.toString()}:${found.mtimeMs.toString()}`;
      const kept = await keptTextOf(chapterId, stamp);

      if (kept !== null) {
        const count = kept.parts.length;
        const start = Math.min(Math.max(from, 0), Math.max(count - 1, 0));

        return linesOf([
          { kind: "head", parts: count },
          ...[...range(start, count), ...range(0, start)].flatMap((part): BookTextLine[] => {
            const held = kept.parts[part];

            return held === undefined
              ? []
              : [
                  {
                    kind: "part",
                    part,
                    blocks: held.blocks,
                    ...(isWithHtml ? { html: held.html } : {}),
                  },
                ];
          }),
          { kind: "end", contents: kept.contents },
        ]);
      }

      const inside = new Map<string, string>();
      const opened = await openBookFile(chapter.path, (href) => {
        const address = addressFor(href);

        inside.set(address, href);

        return address;
      }).catch(() => null);

      if (opened === null || opened.layout !== "reflow") {
        return null;
      }

      const count = opened.spine.length;
      const start = Math.min(Math.max(from, 0), Math.max(count - 1, 0));

      return (async function* read(): AsyncGenerator<BookTextLine> {
        const parts: BookTextPart[] = Array.from({ length: count }, () => ({
          blocks: [],
          html: "",
        }));

        yield { kind: "head", parts: count };

        for await (const one of readBookText(
          opened,
          [...range(start, count), ...range(0, start)],
          (address) => inside.get(address) ?? null,
        )) {
          parts[one.part] = { blocks: one.blocks, html: one.html };
          yield {
            kind: "part",
            part: one.part,
            blocks: one.blocks,
            ...(isWithHtml ? { html: one.html } : {}),
          };
        }

        const contents = contentsOfBook(
          await opened.readContents().catch(() => []),
          parts.map((part) => part.blocks),
        );

        yield { kind: "end", contents };
        await keepText(chapterId, { version: BOOK_TEXT_VERSION, stamp, contents, parts });
      })();
    },

    readCover: async (bookId) => {
      const chosen = await readFile(chosenCoverOf(bookId)).catch(() => null);

      if (chosen !== null) {
        return { bytes: new Uint8Array(chosen), contentType: "image/webp" };
      }

      const foundCover = await readFile(foundCoverOf(bookId)).catch(() => null);
      const found =
        foundCover === null
          ? null
          : { bytes: new Uint8Array(foundCover), contentType: "image/webp" };

      const chapters = await db
        .select({
          id: bookChapter.id,
          path: bookChapter.path,
          format: bookChapter.format,
          bookPath: book.path,
          libraryPath: library.path,
        })
        .from(bookChapter)
        .innerJoin(book, eq(book.id, bookChapter.bookId))
        .innerJoin(library, eq(library.id, book.libraryId))
        .where(and(eq(bookChapter.bookId, bookId), isNull(bookChapter.missingSince)))
        .orderBy(asc(bookChapter.number));
      const first =
        chapters.find(
          (chapter) => !isAudiobookFormat(BookFormatSchema.catch("cbz").parse(chapter.format)),
        ) ?? chapters[0];

      if (first === undefined) {
        return found;
      }

      if (isAudiobookFormat(BookFormatSchema.catch("cbz").parse(first.format))) {
        const opened = await openBookFile(first.path).catch(() => null);
        const carried = opened?.layout === "audio" ? await opened.readCover() : null;
        const drawn = carried === null ? null : await drawBookCover(carried, COVER_WIDTH);

        if (drawn !== null) {
          return drawn;
        }

        const art = await readFolderArt(
          first.bookPath,
          first.bookPath !== first.path,
          first.libraryPath,
        );

        return art === null ? found : ((await drawBookCover(art, COVER_WIDTH)) ?? found);
      }

      if (found !== null) {
        return found;
      }

      if (first.format !== "epub" && first.format !== "pdf") {
        return pageOf(first.id, 0, COVER_WIDTH);
      }

      const opened = await openBookFile(first.path).catch(() => null);

      if (opened?.layout === "fixed") {
        return pageOf(first.id, 0, COVER_WIDTH);
      }

      const cover = opened?.layout === "reflow" ? await opened.readCover() : null;

      return cover === null ? null : drawBookCover(cover, COVER_WIDTH);
    },

    saveProgress: async (profileId, chapterId, where) => {
      const chapter = await chapterFor(chapterId);

      if (chapter === null || (where.pageNumber === null && where.fraction === null)) {
        return false;
      }

      const now = new Date();

      await upsert(db, readingProgress, {
        values: [
          {
            id: randomUUID(),
            profileId,
            bookId: chapter.bookId,
            chapterId,
            pageNumber: where.pageNumber,
            fraction: where.fraction,
            isFinished: where.isFinished,
            updatedAt: now,
          },
        ],
        target: [readingProgress.profileId, readingProgress.chapterId],
        set: {
          pageNumber: where.pageNumber,
          fraction: where.fraction,
          isFinished: where.isFinished,
          updatedAt: now,
        },
      });

      return true;
    },

    readProgress: async (profileId, bookId) => {
      const rows = (
        await db
          .select()
          .from(readingProgress)
          .innerJoin(bookChapter, eq(bookChapter.id, readingProgress.chapterId))
          .where(
            and(
              eq(readingProgress.profileId, profileId),
              eq(readingProgress.bookId, bookId),
              isNull(bookChapter.missingSince),
            ),
          )
      ).map((row) => row.reading_progress);

      return rows.map((row) => ({
        bookId: row.bookId,
        chapterId: row.chapterId,
        pageNumber: row.pageNumber,
        fraction: row.fraction,
        isFinished: row.isFinished,
        updatedAt: row.updatedAt.toISOString(),
      }));
    },

    listReading: async (viewer, profileId, limit) => {
      const everyPlace = await db
        .select({
          bookId: readingProgress.bookId,
          chapterId: readingProgress.chapterId,
          chapterTitle: bookChapter.title,
          chapterNumber: bookChapter.number,
          pageCount: bookChapter.pageCount,
          pageNumber: readingProgress.pageNumber,
          fraction: readingProgress.fraction,
          isFinished: readingProgress.isFinished,
          updatedAt: readingProgress.updatedAt,
        })
        .from(readingProgress)
        .innerJoin(bookChapter, eq(bookChapter.id, readingProgress.chapterId))
        .where(and(eq(readingProgress.profileId, profileId), isNull(bookChapter.missingSince)))
        .orderBy(readingProgress.bookId, desc(readingProgress.updatedAt));
      const latest = everyPlace.filter(
        (row, at) => at === 0 || everyPlace[at - 1]?.bookId !== row.bookId,
      );

      const recent = latest
        .sort((one, other) => other.updatedAt.getTime() - one.updatedAt.getTime())
        .slice(0, limit);

      if (recent.length === 0) {
        return [];
      }

      const books = await service.find(viewer, { ids: recent.map((row) => row.bookId) });
      const lastChapters = await db
        .select({ bookId: bookChapter.bookId, last: max(bookChapter.number) })
        .from(bookChapter)
        .where(
          and(
            inArray(
              bookChapter.bookId,
              recent.map((row) => row.bookId),
            ),
            isNull(bookChapter.missingSince),
          ),
        )
        .groupBy(bookChapter.bookId);
      const lastOf = new Map(lastChapters.map((row) => [row.bookId, row.last]));
      const byId = new Map(books.map((one) => [one.id, one]));

      return recent.flatMap((row) => {
        const found = byId.get(row.bookId);

        return found === undefined
          ? []
          : [
              {
                book: found,
                chapterId: row.chapterId,
                chapterTitle: row.chapterTitle,
                pageNumber: row.pageNumber,
                pageCount: row.pageCount,
                fraction: row.fraction,
                isFinished: row.isFinished && lastOf.get(row.bookId) === row.chapterNumber,
                updatedAt: row.updatedAt.toISOString(),
              },
            ];
      });
    },

    forgetReading: async (profileId, bookId) => {
      await db
        .delete(readingProgress)
        .where(
          and(
            eq(readingProgress.profileId, profileId),
            bookId === undefined ? undefined : eq(readingProgress.bookId, bookId),
          ),
        );
    },

    readBookmarks: async (profileId, bookId) => {
      const rows = await db
        .select({
          id: readingBookmark.id,
          bookId: readingBookmark.bookId,
          chapterId: readingBookmark.chapterId,
          chapterNumber: bookChapter.number,
          pageNumber: readingBookmark.pageNumber,
          fraction: readingBookmark.fraction,
          pageShown: readingBookmark.pageShown,
          excerpt: readingBookmark.excerpt,
          picture: readingBookmark.picture,
          createdAt: readingBookmark.createdAt,
        })
        .from(readingBookmark)
        .innerJoin(bookChapter, eq(bookChapter.id, readingBookmark.chapterId))
        .where(
          and(
            eq(readingBookmark.profileId, profileId),
            eq(readingBookmark.bookId, bookId),
            isNull(bookChapter.missingSince),
          ),
        );

      return rows
        .sort(
          (one, other) =>
            one.chapterNumber - other.chapterNumber ||
            (one.pageNumber ?? one.fraction ?? 0) - (other.pageNumber ?? other.fraction ?? 0),
        )
        .map((row) => ({
          id: row.id,
          bookId: row.bookId,
          chapterId: row.chapterId,
          pageNumber: row.pageNumber,
          fraction: row.fraction,
          pageShown: row.pageShown,
          excerpt: row.excerpt,
          picture: row.picture,
          createdAt: row.createdAt.toISOString(),
        }));
    },

    saveBookmark: async (profileId, bookmarkId, where) => {
      const chapter = await chapterFor(where.chapterId);

      if (chapter === null) {
        return false;
      }

      const [kept] = await db
        .select({ profileId: readingBookmark.profileId })
        .from(readingBookmark)
        .where(eq(readingBookmark.id, bookmarkId))
        .limit(1);

      if (kept !== undefined) {
        return kept.profileId === profileId;
      }

      await db.insert(readingBookmark).values({
        id: bookmarkId,
        profileId,
        bookId: chapter.bookId,
        chapterId: chapter.id,
        pageNumber: where.pageNumber,
        fraction: where.fraction,
        pageShown: where.pageShown,
        excerpt: where.excerpt,
        picture: where.picture,
      });

      return true;
    },

    forgetBookmark: async (profileId, bookmarkId) => {
      await db
        .delete(readingBookmark)
        .where(and(eq(readingBookmark.id, bookmarkId), eq(readingBookmark.profileId, profileId)));
    },

    readChapterFile: async (chapterId) => {
      const chapter = await chapterFor(chapterId);

      return chapter === null
        ? null
        : { path: chapter.path, format: BookFormatSchema.catch("cbz").parse(chapter.format) };
    },

    saveListening: async (profileId, bookId, where) => {
      const chapter = await chapterFor(where.chapterId);

      if (
        chapter === null ||
        chapter.bookId !== bookId ||
        !isAudiobookFormat(BookFormatSchema.catch("cbz").parse(chapter.format))
      ) {
        return false;
      }

      await upsert(db, listeningProgress, {
        values: [
          {
            id: randomUUID(),
            profileId,
            bookId,
            chapterId: where.chapterId,
            positionSeconds: where.positionSeconds,
            isFinished: where.isFinished,
          },
        ],
        target: [listeningProgress.profileId, listeningProgress.bookId],
        set: {
          chapterId: where.chapterId,
          positionSeconds: where.positionSeconds,
          isFinished: where.isFinished,
          updatedAt: new Date(),
        },
      });

      return true;
    },

    readListening: async (profileId, bookId) => {
      const [row] = await db
        .select()
        .from(listeningProgress)
        .where(
          and(eq(listeningProgress.profileId, profileId), eq(listeningProgress.bookId, bookId)),
        )
        .limit(1);

      return row === undefined
        ? null
        : {
            bookId: row.bookId,
            chapterId: row.chapterId,
            positionSeconds: row.positionSeconds,
            isFinished: row.isFinished,
            updatedAt: row.updatedAt.toISOString(),
          };
    },

    listListening: async (viewer, profileId, limit) => {
      const recent = await db
        .select()
        .from(listeningProgress)
        .where(eq(listeningProgress.profileId, profileId))
        .orderBy(desc(listeningProgress.updatedAt))
        .limit(limit);

      if (recent.length === 0) {
        return [];
      }

      const ids = recent.map((row) => row.bookId);
      const books = new Map((await service.find(viewer, { ids })).map((one) => [one.id, one]));
      const matched = new Map(
        (
          await db
            .select({
              id: book.id,
              title: book.title,
              seriesName: book.seriesName,
              matchedChapters: book.matchedChapters,
              foundChapters: book.foundChapters,
              chapterEdits: book.chapterEdits,
            })
            .from(book)
            .where(inArray(book.id, ids))
        ).map((one) => [one.id, one]),
      );
      const tracks = (
        await db
          .select({
            id: bookChapter.id,
            bookId: bookChapter.bookId,
            title: bookChapter.title,
            format: bookChapter.format,
            durationSeconds: bookChapter.durationSeconds,
            marks: bookChapter.marks,
          })
          .from(bookChapter)
          .where(
            and(
              inArray(bookChapter.bookId, ids),
              inArray(bookChapter.format, [...AUDIOBOOK_FORMATS]),
              isNull(bookChapter.missingSince),
            ),
          )
          .orderBy(asc(bookChapter.number))
      ).map((track) => ({
        ...track,
        format: BookFormatSchema.catch("mp3").parse(track.format),
        durationSeconds: track.durationSeconds ?? 0,
        marks: MarksSchema.parse(JsonValueSchema.catch(null).parse(track.marks ?? null)),
      }));

      const isFoundPreferred = await prefersFound();

      return recent.flatMap((row) => {
        const found = books.get(row.bookId);
        const kept = matched.get(row.bookId);
        const heard = tracks.filter((track) => track.bookId === row.bookId);
        const own = kept === undefined ? heard : withChosenChapters(heard, kept, isFoundPreferred);
        const at = own.findIndex((track) => track.id === row.chapterId);

        if (found === undefined || at === -1) {
          return [];
        }

        const before = own.slice(0, at).reduce((all, track) => all + track.durationSeconds, 0);

        return [
          {
            book: found,
            chapterId: row.chapterId,
            chapterTitle: chapterHeardAt(
              own[at]?.title ?? "",
              own[at]?.marks ?? [],
              row.positionSeconds,
            ),
            positionSeconds: row.positionSeconds,
            heardSeconds: before + row.positionSeconds,
            durationSeconds: own.reduce((all, track) => all + track.durationSeconds, 0),
            isFinished: row.isFinished,
            updatedAt: row.updatedAt.toISOString(),
          },
        ];
      });
    },

    forgetListening: async (profileId, bookId) => {
      await db
        .delete(listeningProgress)
        .where(
          and(
            eq(listeningProgress.profileId, profileId),
            bookId === undefined ? undefined : eq(listeningProgress.bookId, bookId),
          ),
        );
    },

    searchMatches: async (query) =>
      query.trim() === "" || matching === null
        ? []
        : (matching.now ?? matching).search(query.trim()),

    correct: async (bookId, openLibraryId) => {
      const [held] = await db
        .select({ id: book.id })
        .from(book)
        .where(eq(book.id, bookId))
        .limit(1);

      if (held === undefined) {
        return false;
      }

      const asking = matching === null ? null : (matching.now ?? matching);
      const found = asking === null ? null : await asking.describe(openLibraryId);

      if (found === null || asking === null) {
        return false;
      }

      const picture =
        found.posterUrl === null
          ? null
          : await asking.picture(found.posterUrl.replace(/-M\.jpg$/, "-L.jpg"));

      const drawn =
        picture === null
          ? null
          : await drawBookCover({ bytes: picture, contentType: "image/jpeg" }, COVER_WIDTH);

      if (drawn === null) {
        await rm(chosenCoverOf(bookId), { force: true });
      } else {
        await mkdir(chosenCovers, { recursive: true });
        await writeFile(chosenCoverOf(bookId), drawn.bytes);
      }

      const changed = await db
        .update(book)
        .set({
          title: found.title,
          year: found.year,
          overview: found.overview,
          ...(found.authors.length === 0 ? {} : { authors: found.authors }),
          ...(found.subjects.length === 0 ? {} : { genres: found.subjects }),
          externalId: `openlibrary:OL${openLibraryId.toString()}W`,
          posterUrl: found.posterUrl,
          isCorrected: true,
          updatedAt: new Date(),
        })
        .where(eq(book.id, bookId));

      return countAffected(changed) > 0;
    },

    forgetCorrection: async (bookId) => {
      const [held] = await db
        .select({ matchedChapters: book.matchedChapters, chapterEdits: book.chapterEdits })
        .from(book)
        .where(eq(book.id, bookId))
        .limit(1);
      const isEditedOverMatch =
        MarksSchema.parse(JsonValueSchema.catch(null).parse(held?.matchedChapters ?? null)).length >
          0 && KeptEditsSchema.parse(held?.chapterEdits).use !== "files";
      const changed = await db
        .update(book)
        .set({
          isCorrected: false,
          externalId: null,
          posterUrl: null,
          subtitle: null,
          publisher: null,
          language: null,
          keptFields: null,
          matchedChapters: null,
          ...(isEditedOverMatch ? { chapterEdits: null } : {}),
          matchState: null,
          isAbridged: null,
          updatedAt: new Date(),
        })
        .where(eq(book.id, bookId));

      if (countAffected(changed) === 0) {
        return false;
      }

      await db.update(bookChapter).set({ modifiedAtMs: 0 }).where(eq(bookChapter.bookId, bookId));
      await rm(chosenCoverOf(bookId), { force: true });

      return true;
    },

    readMatchSubject: async (bookId) => {
      const [row] = await db.select().from(book).where(eq(book.id, bookId)).limit(1);

      if (row === undefined) {
        return null;
      }

      const files = await db
        .select({
          format: bookChapter.format,
          title: bookChapter.title,
          durationSeconds: bookChapter.durationSeconds,
          marks: bookChapter.marks,
          path: bookChapter.path,
        })
        .from(bookChapter)
        .where(and(eq(bookChapter.bookId, bookId), isNull(bookChapter.missingSince)))
        .orderBy(asc(bookChapter.number));
      const [shelf] = await db
        .select({ path: library.path })
        .from(library)
        .where(eq(library.id, row.libraryId))
        .limit(1);
      const heard = files.filter((file) =>
        isAudiobookFormat(BookFormatSchema.catch("cbz").parse(file.format)),
      );
      const seconds = heard.reduce((sum, file) => sum + (file.durationSeconds ?? 0), 0);
      const kept = row.externalId?.startsWith("audible:") === true ? row.externalId.slice(8) : null;

      return {
        book: toBook(row, files.length, heard.length, 0),
        seconds: seconds > 0 ? seconds : null,
        files: heard
          .map((file) =>
            shelf === undefined
              ? basename(file.path)
              : relative(shelf.path, file.path).split(sep).join("/"),
          )
          .toSorted((one, other) => one.localeCompare(other)),
        asin: kept ?? asinOfPath(row.path),
        chapters: chaptersAcross(
          heard.map((file) => ({
            ...file,
            marks: MarksSchema.parse(JsonValueSchema.catch(null).parse(file.marks ?? null)),
          })),
        ),
      };
    },

    applyAudiobookMatch: async (bookId, found, choice) => {
      const [row] = await db
        .select({ keptFields: book.keptFields })
        .from(book)
        .where(eq(book.id, bookId))
        .limit(1);

      if (row === undefined) {
        return false;
      }

      const takes = new Set(choice.fields);
      const kept = fieldsIn(JsonValueSchema.catch(null).parse(row.keptFields ?? null));

      if (takes.has("cover") && choice.cover !== null) {
        const drawn = await drawBookCover(
          { bytes: choice.cover, contentType: "image/jpeg" },
          COVER_WIDTH,
        );

        if (drawn !== null) {
          await mkdir(chosenCovers, { recursive: true });
          await writeFile(chosenCoverOf(bookId), drawn.bytes);
        }
      }

      const changed = await db
        .update(book)
        .set({
          ...(takes.has("title") ? { title: found.title } : {}),
          ...(takes.has("subtitle") ? { subtitle: found.subtitle } : {}),
          ...(takes.has("authors") && found.authors.length > 0 ? { authors: found.authors } : {}),
          ...(takes.has("narrators") && found.narrators.length > 0
            ? { narrators: found.narrators }
            : {}),
          ...(takes.has("series")
            ? {
                seriesName: found.series?.name ?? null,
                seriesPosition: found.series?.position ?? null,
              }
            : {}),
          ...(takes.has("overview") ? { overview: found.overview } : {}),
          ...(takes.has("genres") && found.genres.length > 0 ? { genres: found.genres } : {}),
          ...(takes.has("year") ? { year: found.year } : {}),
          ...(takes.has("publisher") ? { publisher: found.publisher } : {}),
          ...(takes.has("language") ? { language: found.language } : {}),
          ...(takes.has("cover") ? { posterUrl: found.coverUrl } : {}),
          ...(takes.has("chapters") && choice.chapters !== null
            ? { matchedChapters: [...choice.chapters], chapterEdits: null }
            : {}),
          externalId: `${found.source}:${found.id}`,
          keptFields: [...new Set([...kept, ...takes])],
          matchState: "matched",
          isAbridged: found.isAbridged,
          updatedAt: new Date(),
        })
        .where(eq(book.id, bookId));

      return countAffected(changed) > 0;
    },

    setMatchState: async (bookId, state) => {
      const changed = await db.update(book).set({ matchState: state }).where(eq(book.id, bookId));

      return countAffected(changed) > 0;
    },

    matchCovers: async (libraryId) => {
      const key = libraryId ?? "*";

      if (matching === null || matchingNow.has(key)) {
        return 0;
      }

      matchingNow.add(key);

      try {
        const tried = await readTried();
        const rows = await db
          .select({ id: book.id, title: book.title, authors: book.authors })
          .from(book)
          .where(
            and(
              libraryId === undefined ? undefined : eq(book.libraryId, libraryId),
              isNull(book.externalId),
              eq(book.isCorrected, false),
              notExists(
                db
                  .select({ id: bookChapter.id })
                  .from(bookChapter)
                  .where(
                    and(
                      eq(bookChapter.bookId, book.id),
                      inArray(bookChapter.format, [...AUDIOBOOK_FORMATS]),
                    ),
                  ),
              ),
            ),
          );
        let matched = 0;

        await mkdir(foundCovers, { recursive: true });

        for (const row of rows) {
          if (tried.has(row.id)) {
            continue;
          }

          tried.add(row.id);

          const authors = namesIn(JsonValueSchema.catch(null).parse(row.authors ?? null)) ?? [];
          const found = await matching
            .search([row.title, authors[0] ?? ""].join(" ").trim())
            .catch(() => []);
          const pick = found.find((one) => isSameBook(one, row.title, authors));
          const picture =
            pick?.coverUrl === null || pick === undefined
              ? null
              : await matching.picture(pick.coverUrl.replace(/-M\.jpg$/u, "-L.jpg"));

          if (pick !== undefined && picture !== null) {
            const drawn = await drawBookCover(
              { bytes: picture, contentType: "image/jpeg" },
              COVER_WIDTH,
            );

            if (drawn !== null) {
              await writeFile(foundCoverOf(row.id), drawn.bytes);
            }

            await db
              .update(book)
              .set({
                externalId: `openlibrary:OL${pick.openLibraryId.toString()}W`,
                posterUrl: pick.coverUrl,
              })
              .where(and(eq(book.id, row.id), eq(book.isCorrected, false)));
            matched += 1;
          }

          await writeFile(triedFile, JSON.stringify([...tried]));
        }

        return matched;
      } finally {
        matchingNow.delete(key);
      }
    },
  };

  return service;
};

export type { BookQuery, BookService };

export { createDatabaseBookService };
