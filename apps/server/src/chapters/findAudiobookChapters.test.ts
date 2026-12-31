import { describe, expect, it, vi } from "vitest";
import { CHAPTER_SETTINGS_DEFAULTS } from "@ValenceContracts/schemas/ChapterSettings";
import { findAudiobookChapters } from "@ValenceServer/chapters/findAudiobookChapters";
import type { AudiobookToName, EbookBeside } from "@ValenceServer/chapters/ChapterFindingStore";
import type { AudiobookChapterMeans } from "@ValenceServer/chapters/findAudiobookChapters";

const book = (overrides: Partial<AudiobookToName> = {}): AudiobookToName => ({
  id: "book",
  title: "Harbour Lights",
  bookNames: ["Harbour Lights"],
  authors: ["Ada Writer"],
  files: [
    { path: "/a/1.mp3", title: "Track 1", durationSeconds: 100, marks: [] },
    { path: "/a/2.mp3", title: "Track 2", durationSeconds: 100, marks: [] },
  ],
  wantsFound: false,
  found: null,
  ...overrides,
});

const EBOOK: EbookBeside = {
  bookId: "text",
  path: "/b/harbour.epub",
  title: "Harbour Lights",
  authors: ["Ada Writer"],
  addedAt: "2026-01-01T00:00:00.000Z",
};

const named = [
  { title: "Dawn", startSeconds: 0, endSeconds: 100 },
  { title: "Dusk", startSeconds: 100, endSeconds: 200 },
];

const means = (overrides: Partial<AudiobookChapterMeans> = {}) => ({
  settings: { ...CHAPTER_SETTINGS_DEFAULTS, listens: true },
  readContents: vi.fn<AudiobookChapterMeans["readContents"]>(() => Promise.resolve(null)),
  lookUp: vi.fn<AudiobookChapterMeans["lookUp"]>(() => Promise.resolve(null)),
  hear: vi.fn((_path: string, _start: number, _lasts: number) => Promise.resolve("")),
  isCancelled: () => false,
  untilResumed: () => Promise.resolve(),
  now: () => new Date("2026-12-22T00:00:00.000Z"),
  onProblem: vi.fn(),
  ...overrides,
});

describe("findAudiobookChapters", () => {
  it("leaves a book whose files name their chapters alone, unless found ones are wanted", async () => {
    const files = book().files.map((file) => ({ ...file, title: "Named here" }));
    const ways = means({ lookUp: vi.fn(() => Promise.resolve(named)) });

    await expect(findAudiobookChapters(book({ files }), [], ways)).resolves.toBeNull();
    await expect(
      findAudiobookChapters(book({ files, wantsFound: true }), [], ways),
    ).resolves.toMatchObject({ foundBy: "catalogue" });
  });

  it("takes the contents of the same book as text before asking anywhere", async () => {
    const ways = means({
      readContents: vi.fn(() =>
        Promise.resolve([
          { title: "Dawn", depth: 0 },
          { title: "Dusk", depth: 0 },
        ]),
      ),
    });

    await expect(findAudiobookChapters(book(), [EBOOK], ways)).resolves.toMatchObject({
      foundBy: "contents",
      chapters: named,
    });
    expect(ways.lookUp).not.toHaveBeenCalled();
  });

  it("listens to each chapter where nothing else has the titles", async () => {
    const ways = means({
      hear: vi.fn((path: string) =>
        Promise.resolve(path === "/a/1.mp3" ? "Chapter one. Dawn." : "Chapter two. Dusk."),
      ),
    });

    await expect(findAudiobookChapters(book(), [], ways)).resolves.toMatchObject({
      foundBy: "heard",
      chapters: [
        { title: "Chapter 1: Dawn", startSeconds: 0 },
        { title: "Chapter 2: Dusk", startSeconds: 100 },
      ],
    });
  });

  it("remembers what it tried, and asks online again after a month without listening again", async () => {
    const lookUp = vi.fn<AudiobookChapterMeans["lookUp"]>(() => Promise.resolve(null));
    const hear = vi.fn(() => Promise.resolve(""));
    const ways = means({ lookUp, hear });
    const kept = await findAudiobookChapters(book(), [], ways);

    expect(kept).toMatchObject({ foundBy: null, tried: ["catalogue", "heard"], chapters: [] });
    lookUp.mockClear();
    hear.mockClear();

    await expect(findAudiobookChapters(book({ found: kept }), [], ways)).resolves.toBeNull();
    expect(ways.lookUp).not.toHaveBeenCalled();

    const later = { ...ways, now: () => new Date("2027-02-01T00:00:00.000Z") };

    await expect(findAudiobookChapters(book({ found: kept }), [], later)).resolves.toMatchObject({
      lookedAt: "2027-02-01T00:00:00.000Z",
    });
    expect(ways.lookUp).toHaveBeenCalledOnce();
    expect(ways.hear).not.toHaveBeenCalled();
  });

  it("does not count a way that failed as tried", async () => {
    const ways = means({
      hear: null,
      lookUp: vi.fn(() => Promise.reject(new Error("unreachable"))),
    });

    await expect(findAudiobookChapters(book(), [], ways)).resolves.toMatchObject({ tried: [] });
    expect(ways.onProblem).toHaveBeenCalledOnce();
  });

  it("listens on past one chapter that fails, and gives up after three when none can be heard", async () => {
    const partly = means({
      hear: vi.fn((path: string) =>
        path === "/a/1.mp3"
          ? Promise.reject(new Error("unreadable"))
          : Promise.resolve("Chapter two. Dusk."),
      ),
    });

    await expect(findAudiobookChapters(book(), [], partly)).resolves.toMatchObject({
      foundBy: "heard",
      chapters: [{ title: "Track 1" }, { title: "Chapter 2: Dusk" }],
    });

    const hear = vi.fn(() => Promise.reject(new Error("unreachable")));
    const files = Array.from({ length: 6 }, (_, at) => ({
      path: `/a/${at.toString()}.mp3`,
      title: `Track ${at.toString()}`,
      durationSeconds: 100,
      marks: [],
    }));

    await expect(
      findAudiobookChapters(book({ files }), [], means({ hear })),
    ).resolves.toMatchObject({ tried: ["catalogue"] });
    expect(hear).toHaveBeenCalledTimes(3);
  });

  it("goes on looking for names where only numbers were heard", async () => {
    const found = {
      foundBy: "heard" as const,
      tried: ["heard" as const],
      lookedAt: "2026-12-20T00:00:00.000Z",
      lastsSeconds: 200,
      chapters: [
        { title: "Chapter 1", startSeconds: 0, endSeconds: 100 },
        { title: "Chapter 2", startSeconds: 100, endSeconds: 200 },
      ],
    };

    await expect(
      findAudiobookChapters(
        book({ found }),
        [],
        means({ lookUp: vi.fn(() => Promise.resolve(named)) }),
      ),
    ).resolves.toMatchObject({ foundBy: "catalogue", chapters: named });
    await expect(findAudiobookChapters(book({ found }), [], means())).resolves.toMatchObject({
      foundBy: "heard",
      chapters: found.chapters,
      tried: ["heard", "catalogue"],
    });
  });

  it("keeps nothing of a book it was stopped in the middle of", async () => {
    await expect(
      findAudiobookChapters(book(), [], means({ isCancelled: () => true })),
    ).resolves.toBeNull();
  });
});
