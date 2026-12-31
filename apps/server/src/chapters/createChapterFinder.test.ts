import { describe, expect, it, vi } from "vitest";
import { CHAPTER_SETTINGS_DEFAULTS } from "@ValenceContracts/schemas/ChapterSettings";
import { createChapterFinder } from "@ValenceServer/chapters/createChapterFinder";
import type { ChapterFindingStore } from "@ValenceServer/chapters/ChapterFindingStore";

const aStore = () => ({
  audiobookIds: vi.fn<ChapterFindingStore["audiobookIds"]>(() => Promise.resolve(["book"])),
  audiobook: vi.fn<ChapterFindingStore["audiobook"]>(() =>
    Promise.resolve({
      id: "book",
      title: "Harbour Lights",
      bookNames: ["Harbour Lights"],
      authors: [],
      files: [{ path: "/a.m4b", title: "Harbour Lights", durationSeconds: 100, marks: [] }],
      wantsFound: false,
      found: null,
    }),
  ),
  ebooks: vi.fn<ChapterFindingStore["ebooks"]>(() => Promise.resolve([])),
  videos: vi.fn<ChapterFindingStore["videos"]>(() =>
    Promise.resolve([
      { id: "film", path: "/film.mkv", durationSeconds: 6000, found: null },
      { id: "short", path: "/short.mkv", durationSeconds: 60, found: null },
    ]),
  ),
  keepForBook: vi.fn<ChapterFindingStore["keepForBook"]>(() => Promise.resolve()),
  keepForMedia: vi.fn<ChapterFindingStore["keepForMedia"]>(() => Promise.resolve()),
});

const finder = (store: ChapterFindingStore, splitsAtScenes: boolean, looks = vi.fn()) =>
  createChapterFinder({
    store,
    readSettings: () => Promise.resolve({ ...CHAPTER_SETTINGS_DEFAULTS, splitsAtScenes }),
    readContents: () => Promise.resolve(null),
    lookUp: () =>
      Promise.resolve([
        { title: "Dawn", startSeconds: 0, endSeconds: 50 },
        { title: "Dusk", startSeconds: 50, endSeconds: 100 },
      ]),
    readListener: () => Promise.resolve(null),
    readLooks: looks,
    now: () => new Date("2026-12-22T00:00:00.000Z"),
    onProblem: () => undefined,
  });

const run = {
  isCancelled: () => false,
  untilResumed: () => Promise.resolve(),
  onProgress: () => undefined,
};

describe("createChapterFinder", () => {
  it("names audiobooks, and asks only for the films chosen until splitting them all is on", async () => {
    const store = aStore();
    const looks = vi.fn(() => Promise.resolve([]));

    await expect(finder(store, false, looks).run(run)).resolves.toEqual({ named: 1, split: 0 });
    expect(store.keepForBook).toHaveBeenCalledWith(
      "book",
      expect.objectContaining({ foundBy: "catalogue" }),
    );
    expect(store.videos).toHaveBeenCalledWith(false);
  });

  it("splits films long enough to need it, and remembers one with nowhere to split", async () => {
    const store = aStore();
    const looks = vi.fn(() => Promise.resolve([]));

    await expect(finder(store, true, looks).run(run)).resolves.toEqual({ named: 1, split: 0 });
    expect(looks).toHaveBeenCalledExactlyOnceWith("/film.mkv");
    expect(store.keepForMedia).toHaveBeenCalledWith(
      "film",
      expect.objectContaining({ foundBy: null, chapters: [] }),
    );
  });

  it("gives up after three films in a row cannot be read, remembering none of them", async () => {
    const store = aStore();
    const looks = vi.fn(() => Promise.reject(new Error("unreachable")));

    store.videos.mockResolvedValue(
      ["a", "b", "c", "d"].map((id) => ({
        id,
        path: `/${id}.mkv`,
        durationSeconds: 6000,
        found: null,
      })),
    );
    await finder(store, true, looks).run(run);

    expect(looks).toHaveBeenCalledTimes(3);
    expect(store.keepForMedia).not.toHaveBeenCalled();
  });

  it("stops when it is cancelled", async () => {
    const store = aStore();

    await finder(store, true).run({ ...run, isCancelled: () => true });

    expect(store.keepForBook).not.toHaveBeenCalled();
  });
});
