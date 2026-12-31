import { describe, expect, it, vi } from "vitest";
import type { AudiobookCatalogue } from "@ValenceServer/books/matching/AudiobookCatalogue";
import type { AudiobookFound } from "@ValenceServer/books/matching/AudiobookFound";
import type { BookMatchSubject } from "@ValenceServer/books/matching/BookMatchSubject";
import { chaptersForRecording } from "@ValenceServer/books/matching/chaptersForRecording";

const CHAPTERS = [{ title: "Dawn", startSeconds: 0, endSeconds: 200 }];

const FOUND: AudiobookFound = {
  source: "audible",
  id: "B000000001",
  asin: "B000000001",
  title: "Harbour Lights",
  subtitle: null,
  authors: [],
  narrators: [],
  series: null,
  year: null,
  runtimeSeconds: 200,
  overview: null,
  genres: [],
  publisher: null,
  language: null,
  isAbridged: false,
  coverUrl: null,
};

const subject = (
  seconds: number | null,
  chapters: BookMatchSubject["chapters"] = [],
): BookMatchSubject => ({
  book: {
    id: "6f4e0c1a-8b0b-4c55-9d7d-6a6a7f0c0002",
    libraryId: "2b6f0cc9-04f0-4f26-9f1a-1d5b2ea92d9f",
    title: "Harbour Lights",
    layout: "audio",
    direction: "leftToRight",
    year: null,
    overview: null,
    genres: null,
    authors: null,
    rating: null,
    hasCover: false,
    chapterCount: 1,
    addedAt: "2026-09-18T00:00:00.000Z",
    updatedAt: "2026-09-18T00:00:00.000Z",
  },
  seconds,
  files: [],
  asin: null,
  chapters,
});

const catalogue: AudiobookCatalogue = {
  sources: () => Promise.resolve([]),
  search: () => Promise.resolve([]),
  find: () => Promise.resolve(null),
  chapters: vi.fn(() =>
    Promise.resolve({ runtimeSeconds: null, chapters: CHAPTERS, introSeconds: 0, outroSeconds: 0 }),
  ),
  picture: () => Promise.resolve(null),
};

const chapter = (title: string, startSeconds: number, endSeconds: number) => ({
  title,
  startSeconds,
  endSeconds,
});

const selling = (
  chapters: ReturnType<typeof chapter>[],
  introSeconds = 0,
  outroSeconds = 0,
): AudiobookCatalogue => ({
  ...catalogue,
  chapters: () => Promise.resolve({ runtimeSeconds: null, chapters, introSeconds, outroSeconds }),
});

describe("chaptersForRecording", () => {
  it("gives the chapters only of a recording that lasts as long as the files", async () => {
    await expect(chaptersForRecording(catalogue, subject(202), FOUND)).resolves.toEqual([
      { title: "Dawn", startSeconds: 0, endSeconds: 202 },
    ]);
    await expect(chaptersForRecording(catalogue, subject(300), FOUND)).resolves.toBeNull();
  });

  it("keeps the files’ own times where they mark the same chapters", async () => {
    const own = [chapter("Chapter 1", 0, 3700), chapter("Chapter 2", 3700, 10_100)];

    await expect(
      chaptersForRecording(
        selling([chapter("Dawn", 0, 3680), chapter("Dusk", 3680, 10_000)]),
        subject(10_100, own),
        FOUND,
      ),
    ).resolves.toEqual([chapter("Dawn", 0, 3700), chapter("Dusk", 3700, 10_100)]);
  });

  it("takes no times from a recording that lasts a little longer or shorter", async () => {
    await expect(
      chaptersForRecording(
        selling([chapter("Dawn", 0, 3680), chapter("Dusk", 3680, 10_000)]),
        subject(10_100, [chapter("Book", 0, 10_100)]),
        FOUND,
      ),
    ).resolves.toBeNull();
  });

  it("leaves out Audible’s own words where the files do without them", async () => {
    await expect(
      chaptersForRecording(
        selling([chapter("Dawn", 0, 104), chapter("Dusk", 104, 1009)], 4, 5),
        subject(1000),
        FOUND,
      ),
    ).resolves.toEqual([chapter("Dawn", 0, 100), chapter("Dusk", 100, 1000)]);
  });

  it("asks for none where the length or the ASIN is not known", async () => {
    vi.mocked(catalogue.chapters).mockClear();

    await expect(chaptersForRecording(catalogue, subject(null), FOUND)).resolves.toBeNull();
    await expect(
      chaptersForRecording(catalogue, subject(200), { ...FOUND, asin: null }),
    ).resolves.toBeNull();
    expect(catalogue.chapters).not.toHaveBeenCalled();
  });
});
