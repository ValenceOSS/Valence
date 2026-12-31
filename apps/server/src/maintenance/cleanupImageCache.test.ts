import { describe, expect, it } from "vitest";
import { cleanupImageCache } from "@ValenceServer/maintenance/cleanupImageCache";
import type { CacheFileSystem } from "@ValenceServer/maintenance/cleanupImageCache";

const nameFor = (url: string): string => `hash-${url}`;

const harness = (files: Record<string, string[]>) => {
  const removed: string[] = [];

  const fs: CacheFileSystem = {
    list: (directory) => Promise.resolve(files[directory] ?? []),
    remove: (path) => {
      removed.push(path);

      return Promise.resolve();
    },
  };

  return { fs, removed };
};

describe("cleanupImageCache", () => {
  it("keeps cache files a media item still references", async () => {
    const { fs, removed } = harness({
      "/cache": ["hash-a", "hash-a.type", "hash-orphan"],
      "/cache/profiles": [],
    });

    await cleanupImageCache({
      imageCacheDir: "/cache",
      profilesDir: "/cache/profiles",
      files: fs,
      nameFor,
      listArtworkUrls: () => Promise.resolve(["a", null]),
      listKeptPictures: () => Promise.resolve([]),
    });

    expect(removed).toEqual(["/cache/hash-orphan"]);
  });

  it("keeps the narrower copies of a picture still referenced, and removes those of one that is not", async () => {
    const { fs, removed } = harness({
      "/cache": ["hash-a", "hash-a.type", "hash-a-w342", "hash-a-w640", "hash-gone-w342"],
      "/cache/profiles": [],
    });

    await cleanupImageCache({
      imageCacheDir: "/cache",
      profilesDir: "/cache/profiles",
      files: fs,
      nameFor,
      listArtworkUrls: () => Promise.resolve(["a"]),
      listKeptPictures: () => Promise.resolve([]),
    });

    expect(removed).toEqual(["/cache/hash-gone-w342"]);
  });

  it("removes both the body and the type file for an orphaned poster", async () => {
    const { fs, removed } = harness({
      "/cache": ["hash-gone", "hash-gone.type"],
      "/cache/profiles": [],
    });

    await cleanupImageCache({
      imageCacheDir: "/cache",
      profilesDir: "/cache/profiles",
      files: fs,
      nameFor,
      listArtworkUrls: () => Promise.resolve([]),
      listKeptPictures: () => Promise.resolve([]),
    });

    expect(removed.sort()).toEqual(["/cache/hash-gone", "/cache/hash-gone.type"]);
  });

  it("keeps a profile photo still referenced by its stored path", async () => {
    const { fs, removed } = harness({
      "/cache": [],
      "/cache/profiles": ["abc.jpg", "orphan.jpg"],
    });

    await cleanupImageCache({
      imageCacheDir: "/cache",
      profilesDir: "/cache/profiles",
      files: fs,
      nameFor,
      listArtworkUrls: () => Promise.resolve([]),
      listKeptPictures: () => Promise.resolve(["/cache/profiles/abc.jpg"]),
    });

    expect(removed).toEqual(["/cache/profiles/orphan.jpg"]);
  });

  it("keeps the original and processed picture of a face still pointed at, and removes both of one that is not", async () => {
    const { fs, removed } = harness({
      "/cache": [],
      "/cache/profiles": [],
      "/cache/profiles/originals": ["abc.jpg", "gone.png"],
      "/cache/profiles/processed": ["abc.webp", "abc.framed.webp", "gone.webp", "gone.framed.webp"],
    });

    await cleanupImageCache({
      imageCacheDir: "/cache",
      profilesDir: "/cache/profiles",
      files: fs,
      nameFor,
      listArtworkUrls: () => Promise.resolve([]),
      listKeptPictures: () => Promise.resolve(["abc.jpg"]),
    });

    expect(removed).toEqual([
      "/cache/profiles/originals/gone.png",
      "/cache/profiles/processed/gone.webp",
      "/cache/profiles/processed/gone.framed.webp",
    ]);
  });

  it("counts the faces’ folders through as one, so progress runs once", async () => {
    const { fs } = harness({
      "/cache": [],
      "/cache/profiles": ["splash.png"],
      "/cache/profiles/originals": ["abc.jpg"],
      "/cache/profiles/processed": ["abc.webp"],
    });
    const progress: [string, number, number][] = [];

    await cleanupImageCache({
      imageCacheDir: "/cache",
      profilesDir: "/cache/profiles",
      files: fs,
      nameFor,
      listArtworkUrls: () => Promise.resolve([]),
      listKeptPictures: () => Promise.resolve(["abc.jpg", "splash.png"]),
      onProgress: (phase, processed, total) => progress.push([phase, processed, total]),
    });

    expect(progress.filter(([phase]) => phase === "profiles")).toEqual([
      ["profiles", 0, 3],
      ["profiles", 1, 3],
      ["profiles", 2, 3],
      ["profiles", 3, 3],
    ]);
  });

  it("reports how many files it removed in total", async () => {
    const { fs } = harness({
      "/cache": ["hash-orphan"],
      "/cache/profiles": ["orphan.jpg"],
    });

    const total = await cleanupImageCache({
      imageCacheDir: "/cache",
      profilesDir: "/cache/profiles",
      files: fs,
      nameFor,
      listArtworkUrls: () => Promise.resolve([]),
      listKeptPictures: () => Promise.resolve([]),
    });

    expect(total).toBe(2);
  });

  it("reports progress across each directory separately", async () => {
    const { fs } = harness({
      "/cache": ["hash-a", "hash-b"],
      "/cache/profiles": ["only.jpg"],
    });
    const progress: [string, number, number][] = [];

    await cleanupImageCache({
      imageCacheDir: "/cache",
      profilesDir: "/cache/profiles",
      files: fs,
      nameFor,
      listArtworkUrls: () => Promise.resolve(["a", "b"]),
      listKeptPictures: () => Promise.resolve(["/cache/profiles/only.jpg"]),
      onProgress: (phase, processed, total) => progress.push([phase, processed, total]),
    });

    expect(progress).toEqual([
      ["cache", 0, 2],
      ["cache", 1, 2],
      ["cache", 2, 2],
      ["profiles", 0, 1],
      ["profiles", 1, 1],
    ]);
  });

  it("reports a problem for a file that could not be removed, rather than stopping the sweep", async () => {
    const fs: CacheFileSystem = {
      list: (directory) => Promise.resolve(directory === "/cache" ? ["hash-a", "hash-b"] : []),
      remove: (path) =>
        path.endsWith("hash-a")
          ? Promise.reject(new Error("permission denied"))
          : Promise.resolve(),
    };
    const problems: string[] = [];

    const total = await cleanupImageCache({
      imageCacheDir: "/cache",
      profilesDir: "/cache/profiles",
      files: fs,
      nameFor,
      listArtworkUrls: () => Promise.resolve([]),
      listKeptPictures: () => Promise.resolve([]),
      onProblem: (path, reason) => problems.push(`${path}: ${reason.message}`),
    });

    expect(problems).toEqual(["hash-a: permission denied"]);
    expect(total).toBe(1);
  });

  it("keeps the covers and pictures of albums and artists still there, and removes the rest", async () => {
    const { fs, removed } = harness({
      "/cache": [],
      "/cache/profiles": [],
      "/cache/music": ["album-a.webp", "album-gone.webp", "artist-b.webp"],
    });

    const count = await cleanupImageCache({
      imageCacheDir: "/cache",
      profilesDir: "/cache/profiles",
      musicDir: "/cache/music",
      files: fs,
      nameFor,
      listArtworkUrls: () => Promise.resolve([]),
      listKeptPictures: () => Promise.resolve([]),
      listMusicArtwork: () =>
        Promise.resolve(["/cache/music/album-a.webp", "/cache/music/artist-b.webp", null]),
    });

    expect(removed).toEqual(["/cache/music/album-gone.webp"]);
    expect(count).toBe(1);
  });

  it("leaves music artwork alone where it is not told what is kept", async () => {
    const { fs, removed } = harness({
      "/cache": [],
      "/cache/profiles": [],
      "/cache/music": ["album-a.webp"],
    });

    await cleanupImageCache({
      imageCacheDir: "/cache",
      profilesDir: "/cache/profiles",
      files: fs,
      nameFor,
      listArtworkUrls: () => Promise.resolve([]),
      listKeptPictures: () => Promise.resolve([]),
    });

    expect(removed).toEqual([]);
  });
});
