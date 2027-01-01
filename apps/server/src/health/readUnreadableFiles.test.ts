import { describe, expect, it } from "vitest";
import { aMigratedDatabase } from "@ValenceServer/db/aMigratedDatabase";
import {
  book,
  bookChapter,
  jobRun,
  jobRunIssue,
  library,
  mediaItem,
} from "@ValenceServer/db/Schema";
import { aMediaItemRow } from "@ValenceServer/testing/aMediaItemRow";
import { readUnreadableFiles } from "@ValenceServer/health/readUnreadableFiles";

const STARTING_DATABASE_MS = 60_000;

const BROKEN = { code: null, message: "That file could not be probed.", values: {} };

/**
 * A database holding a films library and a music library, with issues recorded against files in
 * both and against a film that became a title.
 *
 * @returns The database.
 */
const aDatabase = async () => {
  const db = await aMigratedDatabase();

  await db.insert(library).values([
    { id: "lib", name: "Films", kind: "movies", path: "/lib" },
    { id: "songs", name: "Music", kind: "music", path: "/songs" },
    { id: "shelf", name: "Audiobooks", kind: "books", path: "/shelf" },
    { id: "heard", name: "Listening", kind: "audiobooks", path: "/heard" },
  ]);
  await db.insert(mediaItem).values([aMediaItemRow("heat", "lib")]);
  await db.insert(book).values({
    id: "read",
    libraryId: "shelf",
    path: "/shelf/Read.m4b",
    title: "Read",
    layout: "audio",
    direction: "leftToRight",
  });
  await db.insert(bookChapter).values({
    id: "read-1",
    bookId: "read",
    path: "/shelf/Read.m4b",
    number: 1,
    title: "Read",
    format: "m4b",
    sizeBytes: 1,
    modifiedAtMs: 1,
  });
  await db.insert(jobRun).values([
    { id: "early", kind: "library.scan", status: "completed" },
    { id: "late", kind: "library.scan", status: "completed" },
  ]);
  await db.insert(jobRunIssue).values([
    { id: "1", jobRunId: "early", path: "/lib/Broken/Broken.mkv", reason: BROKEN, atMs: 1 },
    {
      id: "2",
      jobRunId: "late",
      path: "/lib/Broken/Broken.mkv",
      reason: { ...BROKEN, message: "Later." },
      atMs: 2,
    },
    { id: "3", jobRunId: "late", path: "/lib/heat.mkv", reason: BROKEN, atMs: 2 },
    { id: "4", jobRunId: "late", path: "/lib/Gone/Gone.mkv", reason: BROKEN, atMs: 2 },
    { id: "5", jobRunId: "late", path: "/lib/Broken/poster.jpg", reason: BROKEN, atMs: 2 },
    { id: "6", jobRunId: "late", path: "/songs/track.mkv", reason: BROKEN, atMs: 2 },
    { id: "7", jobRunId: "late", path: "/library/Other.mkv", reason: BROKEN, atMs: 2 },
    { id: "8", jobRunId: "late", path: "/songs/track.flac", reason: BROKEN, atMs: 2 },
    { id: "9", jobRunId: "late", path: "/shelf/Unread.m4b", reason: BROKEN, atMs: 2 },
    { id: "10", jobRunId: "late", path: "/shelf/Read.m4b", reason: BROKEN, atMs: 1 },
    { id: "11", jobRunId: "late", path: "/shelf/Locked", reason: BROKEN, atMs: 2 },
    { id: "12", jobRunId: "late", path: "/heard/Unheard.m4b", reason: BROKEN, atMs: 2 },
    { id: "13", jobRunId: "late", path: "/heard/Unread.epub", reason: BROKEN, atMs: 2 },
  ]);

  return db;
};

const ON_DISK = (path: string): Promise<{ isFolder: boolean; sizeBytes: number | null } | null> =>
  Promise.resolve(
    path === "/lib/Gone/Gone.mkv"
      ? null
      : path.endsWith("Locked")
        ? { isFolder: true, sizeBytes: null }
        : { isFolder: false, sizeBytes: 4096 },
  );

describe("readUnreadableFiles", { timeout: STARTING_DATABASE_MS }, () => {
  it("names each video a scan could not add once, with the latest reason and its size", async () => {
    const files = await readUnreadableFiles(await aDatabase(), ON_DISK);

    expect(files.filter((file) => file.path === "/lib/Broken/Broken.mkv")).toEqual([
      {
        path: "/lib/Broken/Broken.mkv",
        libraryId: "lib",
        libraryName: "Films",
        reason: { ...BROKEN, message: "Later." },
        atMs: 2,
        isFolder: false,
        sizeBytes: 4096,
      },
    ]);
  });

  it("leaves out a file that became a title, one deleted since, and anything that is not a video", async () => {
    const paths = (await readUnreadableFiles(await aDatabase(), ON_DISK)).map((file) => file.path);

    expect(paths).not.toContain("/lib/heat.mkv");
    expect(paths).not.toContain("/lib/Gone/Gone.mkv");
    expect(paths).not.toContain("/lib/Broken/poster.jpg");
  });

  it("reads each library by its own kind of file, and leaves out folders that only start like one", async () => {
    const paths = (await readUnreadableFiles(await aDatabase(), ON_DISK)).map((file) => file.path);

    expect(paths).toContain("/songs/track.flac");
    expect(paths).not.toContain("/songs/track.mkv");
    expect(paths).toContain("/shelf/Unread.m4b");
    expect(paths).not.toContain("/shelf/Read.m4b");
    expect(paths).not.toContain("/library/Other.mkv");
  });

  it("reads an audiobooks library by its audiobooks alone, as its scan does", async () => {
    const paths = (await readUnreadableFiles(await aDatabase(), ON_DISK)).map((file) => file.path);

    expect(paths).toContain("/heard/Unheard.m4b");
    expect(paths).not.toContain("/heard/Unread.epub");
  });

  it("names a folder it could not open, whatever its library reads", async () => {
    const files = await readUnreadableFiles(await aDatabase(), ON_DISK);

    expect(files.find((file) => file.path === "/shelf/Locked")).toMatchObject({
      libraryId: "shelf",
      isFolder: true,
      sizeBytes: null,
    });
  });
});
