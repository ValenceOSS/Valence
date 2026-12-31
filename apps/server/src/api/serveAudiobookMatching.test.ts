import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "@ValenceServer/App";
import { signUpForTest } from "@ValenceServer/auth/signUpForTest";
import { createMemoryAuth } from "@ValenceServer/auth/createMemoryAuth";
import { createMemoryLibraryService } from "@ValenceServer/library/createMemoryLibraryService";
import { createMemoryPlaybackService } from "@ValenceServer/playback/createMemoryPlaybackService";
import { createMemoryPermissionService } from "@ValenceServer/auth/createMemoryPermissionService";
import { createMemoryProfileService } from "@ValenceServer/profiles/createMemoryProfileService";
import { createMemorySegmentService } from "@ValenceServer/segments/createMemorySegmentService";
import { createMemorySubtitleService } from "@ValenceServer/subtitles/createMemorySubtitleService";
import { createMemoryWatchProgressService } from "@ValenceServer/progress/createMemoryWatchProgressService";
import { createMemoryFavouriteService } from "@ValenceServer/favourites/createMemoryFavouriteService";
import { createMemoryRatingService } from "@ValenceServer/ratings/createMemoryRatingService";
import { createMemoryBookService } from "@ValenceServer/books/createMemoryBookService";
import {
  AudiobookMatchListSchema,
  AudiobookMatchPreviewSchema,
  AutoMatchOutcomeSchema,
} from "@ValenceContracts/schemas/AudiobookMatch";
import type { Book } from "@ValenceContracts/schemas/Book";
import type { AudiobookCatalogue } from "@ValenceServer/books/matching/AudiobookCatalogue";
import type { AudiobookSource } from "@ValenceContracts/schemas/AudiobookMatch";
import type { AudiobookFound } from "@ValenceServer/books/matching/AudiobookFound";
import type { BookMatchSubject } from "@ValenceServer/books/matching/BookMatchSubject";
import type { Logger } from "@ValenceServer/logging/Logger";
import type { BookService } from "@ValenceServer/books/createDatabaseBookService";

const BASE = "http://localhost:8420";

const BOOK_ID = "6f4e0c1a-8b0b-4c55-9d7d-6a6a7f0c0002";

const A_BOOK: Book = {
  id: BOOK_ID,
  libraryId: "2b6f0cc9-04f0-4f26-9f1a-1d5b2ea92d9f",
  title: "The Long Way Home",
  layout: "audio",
  direction: "leftToRight",
  year: 2020,
  overview: null,
  genres: null,
  authors: ["Ada Writer"],
  narrators: ["Sam Reader"],
  rating: null,
  hasCover: true,
  chapterCount: 2,
  addedAt: "2026-09-18T00:00:00.000Z",
  updatedAt: "2026-09-18T00:00:00.000Z",
};

const FOUND: AudiobookFound = {
  source: "audible",
  id: "B000000001",
  asin: "B000000001",
  title: "The Long Way Home",
  subtitle: "A Novel",
  authors: ["Ada Writer"],
  narrators: ["Sam Reader"],
  series: { name: "Roads", position: 2 },
  year: 2020,
  runtimeSeconds: 36_000,
  language: "English",
  publisher: "Big House",
  coverUrl: "https://images.example/cover.jpg",
  isAbridged: false,
  overview: "A long way.",
  genres: ["Fiction"],
};

const OTHER: AudiobookFound = {
  ...FOUND,
  id: "B000000002",
  asin: "B000000002",
  title: "A Different Book",
  coverUrl: "https://images.example/other.jpg",
};

const CHAPTERS = [
  { title: "Opening", startSeconds: 0, endSeconds: 600 },
  { title: "One", startSeconds: 600, endSeconds: 36_000 },
];

/**
 * The app, with books that know one audiobook and catalogues that find what they are told to.
 *
 * @param found - What the catalogues find.
 * @param subject - The audiobook as matching reads it.
 * @returns The app and the doubles behind it.
 */
const build = (
  found: AudiobookFound[],
  subject: Partial<BookMatchSubject> = {},
  sources: readonly AudiobookSource[] = ["audible"],
) => {
  const { auth, settings, store } = createMemoryAuth();
  const permissions = createMemoryPermissionService();
  const library = createMemoryLibraryService();
  const scan = vi.spyOn(library, "scan");
  const books: BookService = {
    ...createMemoryBookService({ books: [A_BOOK], chapters: [] }),
    readMatchSubject: vi.fn((bookId: string) =>
      Promise.resolve(
        bookId === BOOK_ID
          ? {
              book: A_BOOK,
              seconds: 36_000,
              files: ["Taylor/We Are Legion.m4b"],
              asin: null,
              chapters: [],
              ...subject,
            }
          : null,
      ),
    ),
    applyAudiobookMatch: vi.fn(() => Promise.resolve(true)),
    setMatchState: vi.fn(() => Promise.resolve(true)),
    forgetCorrection: vi.fn(() => Promise.resolve(true)),
  };
  const log: Logger = {
    debug: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    about: () => log,
    flush: () => Promise.resolve(),
  };
  const catalogue: AudiobookCatalogue = {
    sources: vi.fn(() => Promise.resolve([...sources])),
    search: vi.fn((source: AudiobookSource) =>
      Promise.resolve(found.filter((one) => one.source === source)),
    ),
    find: vi.fn((_source, id: string) =>
      Promise.resolve(found.find((one) => one.id === id) ?? null),
    ),
    chapters: vi.fn(() =>
      Promise.resolve({
        chapters: CHAPTERS,
        runtimeSeconds: 36_000,
        introSeconds: 0,
        outroSeconds: 0,
      }),
    ),
    picture: vi.fn(() => Promise.resolve(new Uint8Array([1, 2, 3]))),
  };
  const app = createApp({
    auth,
    settings,
    permissions,
    countUsers: () => Promise.resolve(1),
    promoteToAdmin: () => Promise.resolve(null),
    library,
    playback: createMemoryPlaybackService(),
    segments: createMemorySegmentService(),
    subtitles: createMemorySubtitleService({}),
    profiles: createMemoryProfileService(),
    progress: createMemoryWatchProgressService(),
    favourites: createMemoryFavouriteService(),
    ratings: createMemoryRatingService(),
    books,
    audiobookCatalogue: catalogue,
    log,
  });

  return { app, auth, permissions, store, books, catalogue, scan, log };
};

let built: ReturnType<typeof build>;

/**
 * Somebody signed in, who may match what a title is only where they are given leave to.
 *
 * @param mayMatch - Whether they are given leave.
 * @returns A way to ask the server as them.
 */
const signedIn = async (mayMatch = true) => {
  const cookie = await signUpForTest(built.app, built.auth, {
    name: "Dan",
    email: "dan@valence.local",
    password: "a-long-password",
  });

  if (mayMatch) {
    built.permissions.state.overrides[built.store.user[0]?.id ?? ""] = [
      { permission: "media.override", effect: "allow" },
    ];
  }

  return (path: string, init: { method?: string; body?: object } = {}) =>
    built.app.request(`${BASE}${path}`, {
      method: init.method ?? "GET",
      headers: { cookie, origin: BASE, "content-type": "application/json" },
      ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
    });
};

beforeEach(() => {
  built = build([OTHER, FOUND]);
});

describe("serveAudiobookMatching", () => {
  it("keeps matching to somebody given leave to correct what a title is", async () => {
    const ask = await signedIn(false);

    expect((await ask(`/api/admin/books/${BOOK_ID}/audiobook-matches`)).status).toBe(404);
    expect(
      (await ask(`/api/admin/books/${BOOK_ID}/audiobook-match/auto`, { method: "POST" })).status,
    ).toBe(404);
  });

  it("searches by the book’s own title and author, best fit first, saying how long its files last and where they are", async () => {
    const ask = await signedIn();
    const answer = await ask(`/api/admin/books/${BOOK_ID}/audiobook-matches`);
    const text = await answer.text();
    const read = AudiobookMatchListSchema.parse(JSON.parse(text));

    expect(built.catalogue.search).toHaveBeenCalledWith("audible", {
      title: "The Long Way Home",
      author: "Ada Writer",
    });
    expect(read.matches.map((match) => match.id)).toEqual(["B000000001", "B000000002"]);
    expect(read.filesSeconds).toBe(36_000);
    expect(read.files).toEqual(["Taylor/We Are Legion.m4b"]);
    expect(text).not.toContain("overview");
  });

  it("searches every catalogue set up at once where none is named, best fit first across them", async () => {
    const fromHardcover: AudiobookFound = {
      ...FOUND,
      source: "hardcover",
      id: "4242",
      asin: null,
      narrators: [],
    };

    built = build([OTHER, fromHardcover, FOUND], {}, ["audible", "hardcover"]);

    const ask = await signedIn();
    const read = AudiobookMatchListSchema.parse(
      await (await ask(`/api/admin/books/${BOOK_ID}/audiobook-matches`)).json(),
    );

    expect(built.catalogue.search).toHaveBeenCalledWith("audible", expect.anything());
    expect(built.catalogue.search).toHaveBeenCalledWith("hardcover", {
      title: "The Long Way Home",
      author: "Ada Writer",
    });
    expect(read.matches.map((match) => `${match.source}:${match.id}`)).toEqual([
      "audible:B000000001",
      "hardcover:4242",
      "audible:B000000002",
    ]);
    expect(read.sources).toEqual(["audible", "hardcover"]);
  });

  it("searches only the catalogue named", async () => {
    built = build([FOUND], {}, ["audible", "hardcover"]);

    const ask = await signedIn();

    await ask(`/api/admin/books/${BOOK_ID}/audiobook-matches?source=hardcover`);

    expect(built.catalogue.search).toHaveBeenCalledTimes(1);
    expect(built.catalogue.search).toHaveBeenCalledWith("hardcover", expect.anything());
  });

  it("answers with what one catalogue found where the other found nothing", async () => {
    built = build([FOUND], {}, ["audible", "hardcover"]);

    const ask = await signedIn();
    const answer = await ask(`/api/admin/books/${BOOK_ID}/audiobook-matches`);

    expect(answer.status).toBe(200);
    expect(AudiobookMatchListSchema.parse(await answer.json()).matches).toHaveLength(1);
  });

  it("searches every catalogue by the words typed, telling an ASIN in them only where it is all that was typed", async () => {
    built = build([FOUND], {}, ["audible", "hardcover"]);

    const ask = await signedIn();

    await ask(
      `/api/admin/books/${BOOK_ID}/audiobook-matches?keywords=${encodeURIComponent("Long Way 1234567890")}`,
    );

    expect(built.catalogue.search).toHaveBeenCalledWith("audible", {
      keywords: "Long Way 1234567890",
    });
    expect(built.catalogue.search).toHaveBeenCalledWith("hardcover", {
      keywords: "Long Way 1234567890",
    });
  });

  it("looks up the ASIN in a pasted link rather than searching", async () => {
    const ask = await signedIn();

    await ask(
      `/api/admin/books/${BOOK_ID}/audiobook-matches?keywords=${encodeURIComponent("https://www.audible.co.uk/pd/Long-Way/B000000001?ref=x")}`,
    );

    expect(built.catalogue.search).toHaveBeenCalledWith("audible", { asin: "B000000001" });
    expect(built.catalogue.search).toHaveBeenCalledTimes(1);
  });

  it("compares the book with a recording field by field, offering its chapters where the length agrees", async () => {
    const ask = await signedIn();
    const read = AudiobookMatchPreviewSchema.parse(
      await (await ask(`/api/admin/books/${BOOK_ID}/audiobook-matches/audible/B000000001`)).json(),
    );

    expect(read.chapterCount).toBe(2);
    expect(read.rows.find((row) => row.field === "series")).toEqual({
      field: "series",
      current: null,
      next: "Roads #2",
    });
    expect(read.rows.some((row) => row.field === "chapters")).toBe(true);
  });

  it("offers no chapters where the recording lasts much longer than the files", async () => {
    built = build([FOUND], { seconds: 20_000 });

    const ask = await signedIn();
    const read = AudiobookMatchPreviewSchema.parse(
      await (await ask(`/api/admin/books/${BOOK_ID}/audiobook-matches/audible/B000000001`)).json(),
    );

    expect(read.chapterCount).toBe(0);
    expect(read.rows.some((row) => row.field === "chapters")).toBe(false);
  });

  it("takes the fields chosen, with the cover from the recording named for it", async () => {
    const ask = await signedIn();
    const answer = await ask(`/api/admin/books/${BOOK_ID}/audiobook-match`, {
      method: "POST",
      body: {
        source: "audible",
        id: "B000000001",
        fields: ["narrators", "cover", "chapters"],
        coverFrom: { source: "audible", id: "B000000002" },
      },
    });

    expect(answer.status).toBe(200);
    expect(built.catalogue.picture).toHaveBeenCalledWith("https://images.example/other.jpg");
    expect(built.books.applyAudiobookMatch).toHaveBeenCalledWith(
      BOOK_ID,
      expect.objectContaining({ id: "B000000001", coverUrl: "https://images.example/other.jpg" }),
      {
        fields: ["narrators", "cover", "chapters"],
        cover: new Uint8Array([1, 2, 3]),
        chapters: CHAPTERS,
      },
    );
  });

  it("matches on its own where one recording clearly fits, taking every field", async () => {
    const ask = await signedIn();
    const read = AutoMatchOutcomeSchema.parse(
      await (
        await ask(`/api/admin/books/${BOOK_ID}/audiobook-match/auto`, { method: "POST" })
      ).json(),
    );

    expect(read).toMatchObject({ outcome: "matched", match: { id: "B000000001" } });
    const [bookId, taken, chosen] = vi.mocked(built.books.applyAudiobookMatch).mock.calls[0] ?? [];

    expect(bookId).toBe(BOOK_ID);
    expect(taken?.id).toBe("B000000001");
    expect(chosen?.fields).toContain("title");
    expect(chosen?.fields).toContain("cover");
  });

  it("logs what it searched, what it decided and how each recording scored", async () => {
    const ask = await signedIn();

    await ask(`/api/admin/books/${BOOK_ID}/audiobook-match/auto`, { method: "POST" });

    expect(built.log.info).toHaveBeenCalledWith(
      "catalogue",
      expect.stringContaining(
        'searched Audible by "The Long Way Home Ada Writer"; matched to "The Long Way Home"',
      ),
    );
    expect(built.log.debug).toHaveBeenCalledWith(
      "catalogue",
      expect.stringContaining('scored 99: "The Long Way Home" read by Sam Reader, 10:00:00'),
    );
  });

  it("takes back a look asked for before, where nothing is found now", async () => {
    built = build([], { book: { ...A_BOOK, match: { state: "review", source: null } } });

    const ask = await signedIn();
    const read = AutoMatchOutcomeSchema.parse(
      await (
        await ask(`/api/admin/books/${BOOK_ID}/audiobook-match/auto`, { method: "POST" })
      ).json(),
    );

    expect(read.outcome).toBe("none");
    expect(built.books.setMatchState).toHaveBeenCalledWith(BOOK_ID, null);
  });

  it("marks a book for review where no recording is sure, and matches nothing", async () => {
    built = build(
      [
        { ...FOUND, narrators: ["A"] },
        { ...FOUND, id: "B2", narrators: ["B"] },
      ],
      {
        book: { ...A_BOOK, narrators: [] },
      },
    );

    const ask = await signedIn();
    const read = AutoMatchOutcomeSchema.parse(
      await (
        await ask(`/api/admin/books/${BOOK_ID}/audiobook-match/auto`, { method: "POST" })
      ).json(),
    );

    expect(read.outcome).toBe("review");
    expect(read.candidates.map((one) => one.id)).toEqual(["B000000001", "B2"]);
    expect(read.filesSeconds).toBe(36_000);
    expect(read.files).toEqual(["Taylor/We Are Legion.m4b"]);
    expect(built.books.setMatchState).toHaveBeenCalledWith(BOOK_ID, "review");
    expect(built.books.applyAudiobookMatch).not.toHaveBeenCalled();
  });

  it("goes back to the files’ own say when unmatched, reading the library again", async () => {
    const ask = await signedIn();

    expect((await ask(`/api/admin/books/${BOOK_ID}/match`, { method: "DELETE" })).status).toBe(200);
    expect(built.scan).toHaveBeenCalledWith(A_BOOK.libraryId, false);
  });
});
