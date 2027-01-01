import { stat } from "node:fs/promises";
import { desc, inArray, like, or } from "drizzle-orm";
import { likeLiterally } from "@ValenceDatabase/likeLiterally";
import { MessageSchema } from "@ValenceI18n/MessageSchema";
import { heldOnThisServer } from "@ValenceServer/visibility/heldOnThisServer";
import { isMediaFile } from "@ValenceServer/library/isMediaFile";
import { isAudioFile } from "@ValenceServer/music/isAudioFile";
import { bookFormatOf } from "@ValenceServer/books/openBookFile";
import { isAudiobookFormat } from "@ValenceContracts/schemas/Book";
import type { BookFormat } from "@ValenceContracts/schemas/Book";
import { bookChapter, jobRunIssue, library, mediaItem } from "@ValenceServer/db/Schema";
import type { AnyValenceDatabase } from "@ValenceServer/db/AnyValenceDatabase";
import type { UnreadableFile } from "@ValenceContracts/schemas/LibraryHealth";

type Found = { isFolder: boolean; sizeBytes: number | null } | null;

/**
 * Whether something is still on disk, whether it is a file or a folder, and how big a file is.
 *
 * @param path - Where it was.
 * @returns What is there, or nothing where it has gone.
 */
const lookAt = (path: string): Promise<Found> =>
  stat(path).then(
    (details) =>
      details.isDirectory()
        ? { isFolder: true, sizeBytes: null }
        : { isFolder: false, sizeBytes: details.size },
    (error: NodeJS.ErrnoException) =>
      error.code === "ENOENT" ? null : { isFolder: true, sizeBytes: null },
  );

/**
 * Whether a book library of some kind reads a file of a format: books read every book and
 * audiobook, and an audiobooks library only the audiobooks.
 *
 * @param kind - The kind of book library.
 * @param format - The file's format, or nothing where it is no book at all.
 * @returns Whether that library would have read it.
 */
const isReadAsBook = (kind: string, format: BookFormat | null): boolean =>
  format !== null && (kind === "books" || isAudiobookFormat(format));

/**
 * Whether a file is one a library of some kind would read: a video for films and series, a track for
 * music, a book or audiobook for books, and only an audiobook for an audiobooks library.
 *
 * @param kind - The kind of library.
 * @param path - The file.
 * @returns Whether that library would have read it.
 */
const isReadBy = (kind: string, path: string): boolean =>
  kind === "music"
    ? isAudioFile(path)
    : kind === "books" || kind === "audiobooks"
      ? isReadAsBook(kind, bookFormatOf(path))
      : isMediaFile(path);

/**
 * Trims the slashes off the end of a path, so a library and what is inside it compare.
 *
 * @param path - The path.
 * @returns It without trailing slashes.
 */
const trimmed = (path: string): string => path.replace(/\/+$/, "");

/**
 * Finds what a scan could not read in this server's libraries: the files that never became a title,
 * book or track, and the folders it could not open, each with the last issue a job recorded against
 * it, and how big a file is. A file a later scan read drops out, and so does anything deleted since.
 *
 * @param db - The database to read.
 * @param find - Whether something is still on disk, and what it is.
 * @returns Each with its library and why it could not be read, newest first.
 */
const readUnreadableFiles = async (
  db: AnyValenceDatabase,
  find: (path: string) => Promise<Found> = lookAt,
): Promise<UnreadableFile[]> => {
  const libraries = await db
    .select({ id: library.id, name: library.name, kind: library.kind, path: library.path })
    .from(library)
    .where(heldOnThisServer());

  if (libraries.length === 0) {
    return [];
  }

  const issues = await db
    .select({ path: jobRunIssue.path, reason: jobRunIssue.reason, atMs: jobRunIssue.atMs })
    .from(jobRunIssue)
    .where(
      or(
        ...libraries.map((one) => like(jobRunIssue.path, `${likeLiterally(trimmed(one.path))}/%`)),
      ),
    )
    .orderBy(desc(jobRunIssue.atMs));
  const latest = new Map<string, (typeof issues)[number]>();

  for (const issue of issues) {
    if (!latest.has(issue.path)) {
      latest.set(issue.path, issue);
    }
  }

  if (latest.size === 0) {
    return [];
  }

  const paths = [...latest.keys()];
  const [titled, chaptered] = await Promise.all([
    db.select({ path: mediaItem.path }).from(mediaItem).where(inArray(mediaItem.path, paths)),
    db.select({ path: bookChapter.path }).from(bookChapter).where(inArray(bookChapter.path, paths)),
  ]);
  const known = new Set([...titled, ...chaptered].map((row) => row.path));
  const candidates = [...latest.values()].filter((issue) => !known.has(issue.path));
  const found = await Promise.all(candidates.map((issue) => find(issue.path)));

  return candidates.flatMap((issue, index) => {
    const home = libraries
      .filter((one) => issue.path.startsWith(`${trimmed(one.path)}/`))
      .toSorted((a, b) => b.path.length - a.path.length)[0];
    const reason = MessageSchema.safeParse(issue.reason);
    const what = found[index];
    const isWanted =
      what !== null &&
      what !== undefined &&
      (what.isFolder || (home !== undefined && isReadBy(home.kind, issue.path)));

    return isWanted && home !== undefined && reason.success
      ? [
          {
            path: issue.path,
            libraryId: home.id,
            libraryName: home.name,
            reason: reason.data,
            atMs: issue.atMs,
            isFolder: what.isFolder,
            sizeBytes: what.sizeBytes,
          },
        ]
      : [];
  });
};

export { readUnreadableFiles };
