import { describe, expect, it, vi } from "vitest";
import type { AudiobookCatalogue } from "@ValenceServer/books/matching/AudiobookCatalogue";
import type { AudiobookFound } from "@ValenceServer/books/matching/AudiobookFound";
import type { BookMatchSubject } from "@ValenceServer/books/matching/BookMatchSubject";
import { troubleWatch } from "@ValenceServer/sources/troubleWatch";
import { findOnlineChapters } from "@ValenceServer/chapters/findOnlineChapters";

const FOUND: AudiobookFound = {
  source: "audible",
  id: "B000000001",
  asin: "B000000001",
  title: "Harbour Lights",
  subtitle: null,
  authors: ["Ada Writer"],
  narrators: ["Sam Reader"],
  series: null,
  year: 2020,
  runtimeSeconds: 200,
  overview: null,
  genres: [],
  publisher: null,
  language: null,
  isAbridged: false,
  coverUrl: null,
};

const SUBJECT: BookMatchSubject = {
  book: {
    id: "6f4e0c1a-8b0b-4c55-9d7d-6a6a7f0c0002",
    libraryId: "2b6f0cc9-04f0-4f26-9f1a-1d5b2ea92d9f",
    title: "Harbour Lights",
    layout: "audio",
    direction: "leftToRight",
    year: 2020,
    overview: null,
    genres: null,
    authors: ["Ada Writer"],
    narrators: ["Sam Reader"],
    rating: null,
    hasCover: false,
    chapterCount: 2,
    addedAt: "2026-09-18T00:00:00.000Z",
    updatedAt: "2026-09-18T00:00:00.000Z",
  },
  seconds: 200,
  files: ["Harbour Lights.m4b"],
  asin: null,
  chapters: [],
};

const CHAPTERS = [{ title: "Dawn", startSeconds: 0, endSeconds: 200 }];

const catalogue = (overrides: Partial<AudiobookCatalogue> = {}): AudiobookCatalogue => ({
  sources: () => Promise.resolve(["audible"]),
  search: vi.fn(() => Promise.resolve([FOUND])),
  find: vi.fn(() => Promise.resolve(null)),
  chapters: vi.fn(() =>
    Promise.resolve({ runtimeSeconds: 200, chapters: CHAPTERS, introSeconds: 0, outroSeconds: 0 }),
  ),
  picture: () => Promise.resolve(null),
  ...overrides,
});

describe("findOnlineChapters", () => {
  it("takes the chapters of the one recording that is surely the same", async () => {
    await expect(findOnlineChapters(catalogue(), SUBJECT)).resolves.toEqual(CHAPTERS);
  });

  it("says so where the chapters could not be asked for, rather than that there are none", async () => {
    const chapters = () => {
      troubleWatch.report({ source: "Audible", reason: "faulty" });

      return Promise.resolve(null);
    };

    await expect(findOnlineChapters(catalogue({ chapters }), SUBJECT)).rejects.toThrow();
  });

  it("takes none from a recording by somebody else, or of another length", async () => {
    const other = { ...FOUND, title: "Another Book", authors: ["Someone Else"] };

    await expect(
      findOnlineChapters(catalogue({ search: () => Promise.resolve([other]) }), SUBJECT),
    ).resolves.toBeNull();
    await expect(findOnlineChapters(catalogue(), { ...SUBJECT, seconds: 400 })).resolves.toBeNull();
  });
});
