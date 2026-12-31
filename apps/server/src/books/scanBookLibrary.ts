import type { UnreadableExplainer } from "@ValenceServer/library/unreadable/UnreadableExplainer";
import { reasonOfAudioFailure } from "@ValenceServer/library/unreadable/reasonOfAudioFailure";
import { reportUnreadablePaths } from "@ValenceServer/library/unreadable/reportUnreadablePaths";
import { underAnyOf } from "@ValenceServer/library/underAnyOf";
import { narratorsOf } from "@ValenceServer/books/narratorsOf";
import type { Message } from "@ValenceI18n/MessageSchema";
import { toMessage } from "@ValenceI18n/toMessage";
import { basename, dirname, relative, sep } from "node:path";
import { bookFormatOf, openBookFile } from "@ValenceServer/books/openBookFile";
import { authorFromPath } from "@ValenceServer/books/authorFromPath";
import { seriesFromPath } from "@ValenceServer/books/seriesFromPath";
import { discOfFolder } from "@ValenceServer/books/discOfFolder";
import { bookAboveDisc } from "@ValenceServer/books/bookAboveDisc";
import { audiobookTitleOf } from "@ValenceContracts/functions/audiobookTitleOf";
import { readBookTitleFromPath } from "@ValenceServer/books/readBookTitleFromPath";
import { readChapterNumberFromPath } from "@ValenceServer/books/readChapterNumberFromPath";
import { directionFor, isAudiobookFormat } from "@ValenceContracts/schemas/Book";
import type { BookFormat, BookLayout, ChapterMark } from "@ValenceContracts/schemas/Book";
import type { ScanResult } from "@ValenceContracts/schemas/Library";

type ScanFindings = {
  files: ScannedFile[];
  unreadable: string[];
  leftOut?: string[];
};

const KEPT_MISSING_FOR_MS = 30 * 24 * 60 * 60 * 1000;

const FILES_A_DISC = 1000;

type ScannedFile = {
  path: string;
  sizeBytes: number;
  modifiedAtMs: number;
};

type StoredChapter = {
  path: string;
  sizeBytes: number;
  modifiedAtMs: number;
  missingSince?: Date | null;
  bookPath?: string;
};

type BookRow = {
  libraryId: string;
  path: string;
  title: string;
  layout: BookLayout;
  direction: "rightToLeft" | "leftToRight";
  year: number | null;
  authors: string[];
  overview: string | null;
  series: { name: string; position: number | null } | null;
  narrators?: string[];
};

type ChapterRow = {
  bookPath: string;
  path: string;
  number: number;
  title: string;
  format: BookFormat;
  pageCount: number | null;
  durationSeconds: number | null;
  marks: ChapterMark[];
  sizeBytes: number;
  modifiedAtMs: number;
};

type BookFileSystem = UnreadableExplainer & {
  listFiles: (root: string) => Promise<ScanFindings>;
};

type ArrivedBook = {
  bookId: string;
  title: string;
  year: number | null;
};

type BookStore = {
  listStored: (libraryId: string) => Promise<StoredChapter[]>;
  upsertBook: (row: BookRow) => Promise<string | null>;
  upsertChapter: (libraryId: string, row: ChapterRow) => Promise<void>;
  removeByPaths: (libraryId: string, paths: string[]) => Promise<number>;
  regroup: (libraryId: string, move: { path: string; from: string; to: string }) => Promise<void>;
  setAside?: (libraryId: string, paths: string[], now: Date) => Promise<void>;
  markFound?: (libraryId: string, paths: string[]) => Promise<void>;
  listMissingSince?: (libraryId: string, before: Date) => Promise<string[]>;
  markScanned: (libraryId: string) => Promise<void>;
};

type ScanBookLibraryOptions = {
  libraryId: string;
  root: string;
  files: BookFileSystem;
  store: BookStore;
  force?: boolean;
  isListenedOnly?: boolean;
  onProblem?: (path: string, reason: Message) => void;
  onProgress?: (processed: number, total: number) => void;
  onAdded?: (book: ArrivedBook) => void;
  isCancelled?: () => boolean;
  readMarks?: (path: string, durationSeconds: number) => Promise<ChapterMark[]>;
  within?: string;
};

/**
 * Decides which book a file belongs to.
 *
 * A folder is a series and each file inside it a chapter, so a file's book is the folder holding it
 * — unless that folder is the library itself, in which case the file is a book of its own and stands
 * alone on the shelf. A folder named for a disc, as a book ripped from CDs is kept, is part of the
 * book in the folder above it, as Audiobookshelf reads it.
 *
 * @param root - The library.
 * @param path - The file.
 * @returns Where the book lives, which is a folder or the file itself.
 */
const bookPathFor = (root: string, path: string): string => {
  const folder = dirname(path);
  const within = relative(root, folder);

  if (within === "" || within === "." || within.startsWith(`..${sep}`)) {
    return path;
  }

  const above = bookAboveDisc(path);

  return above !== null && within.includes(sep) ? above : folder;
};

/**
 * Reads a library of books into the shelf.
 *
 * Shaped like the scan that reads films, and skipping in the same way: a file whose size and time
 * are what they were last time is left alone, so a library of thousands that has gained two costs
 * two. What is different is what a file is asked. There is no probing here — FFmpeg reads none of
 * these formats — so a chapter is opened, counted, and closed.
 *
 * A book's layout is decided by the first chapter that opens: fixed where it paginates ahead of
 * time, reflowing where it lays itself out against a screen. A folder holding both is not something
 * that happens, and where it does the rest is reported as a problem rather than quietly mixed.
 *
 * What a file states about itself is preferred over what its path suggested, the same way a
 * catalogue is preferred over a filename for a film, and the same way Komga and Kavita both read a
 * comic. A series named inside the file wins outright; a volume's own title is taken only where the
 * file is a book in itself, since one chapter's title is not the name of what holds it.
 *
 * A book can also be one of a series of books — a saga of novels, each a book of its own. Which
 * series, and where it comes, is what the book's own package says where it says, and otherwise what
 * its folders say: `Author/Series/1 - Title`. Who wrote it is read from there too, where its files
 * do not say.
 *
 * A file that now belongs to another book, as a disc's tracks do once its folder is read as part
 * of the book above, is moved into it rather than read in afresh, so the places kept in it survive.
 * The first disc still in place gives its book to the whole book, wherever in the scan the first of
 * its files turns up and whichever disc a scan of one folder reaches, so what was matched to it and
 * kept of it carries over; the later discs join that book.
 *
 * A chapter whose file has gone is set aside as missing rather than removed, keeping the places
 * readers and listeners were at in it, and comes back as it was if the file does. It is removed
 * once it has been missing for 30 days, and a book with nothing left is no longer shown in the
 * meantime. One an administrator left out is removed at once, and nothing is set aside where the
 * whole library has gone. An audiobooks library takes only the files that are listened to.
 *
 * Given a folder within the library, only that folder is read again: only what was there can be
 * set aside as gone, books are still told apart from where the library starts, and nothing is done
 * that only a read of the whole library may do, such as letting go of what has long been missing.
 *
 * @param options - The library, where it is, what to read it with, and where to put it.
 * @returns What the scan changed.
 */
const scanBookLibrary = async (options: ScanBookLibraryOptions): Promise<ScanResult> => {
  const {
    libraryId,
    root,
    files,
    store,
    force = false,
    isListenedOnly = false,
    onProblem,
    onProgress,
    onAdded,
    isCancelled,
    readMarks,
    within,
  } = options;

  const isInside = (path: string) => within === undefined || path.startsWith(`${within}${sep}`);
  const walked = await files.listFiles(within ?? root);

  await reportUnreadablePaths(walked.unreadable, files.problemOfUnreadablePath, onProblem);
  const found = walked.files.filter((file) => {
    const format = bookFormatOf(file.path);

    return format !== null && (!isListenedOnly || isAudiobookFormat(format));
  });
  const stored = new Map((await store.listStored(libraryId)).map((row) => [row.path, row]));

  const isHeard = (file: ScannedFile): boolean => {
    const format = bookFormatOf(file.path);

    return format !== null && isAudiobookFormat(format);
  };

  const discOfFile = (path: string): number => discOfFolder(basename(dirname(path))) ?? 0;
  const isRegrouped = (path: string): boolean => {
    const was = stored.get(path)?.bookPath;

    return was !== undefined && was !== bookPathFor(root, path);
  };
  const changed = found
    .filter((file) => {
      const already = stored.get(file.path);

      return (
        force ||
        already === undefined ||
        already.sizeBytes !== file.sizeBytes ||
        already.modifiedAtMs !== file.modifiedAtMs ||
        isRegrouped(file.path)
      );
    })
    .toSorted(
      (one, other) =>
        Number(isHeard(one)) - Number(isHeard(other)) ||
        Number(isRegrouped(other.path)) - Number(isRegrouped(one.path)) ||
        discOfFile(one.path) - discOfFile(other.path) ||
        one.path.localeCompare(other.path, undefined, { numeric: true }),
    );

  const shelved = new Set([...stored.keys()].map((path) => bookPathFor(root, path)));
  const present = new Set(found.map((file) => file.path));
  const isUnreadable = underAnyOf(walked.unreadable);
  const isThere = (row: StoredChapter): boolean =>
    isInside(row.path) && !isUnreadable(row.path)
      ? present.has(row.path)
      : (row.missingSince ?? null) === null;
  const standing = new Set([...stored.values()].flatMap((row) => row.bookPath ?? []));
  const heirs = new Map<string, { path: string; from: string }>();
  const renamed = new Set<string>();

  const moving = [...stored.values()]
    .flatMap((row) => {
      const to = bookPathFor(root, row.path);

      return row.bookPath === undefined || row.bookPath === to || !isThere(row) || standing.has(to)
        ? []
        : [{ path: row.path, from: row.bookPath, to }];
    })
    .toSorted(
      (one, other) =>
        discOfFile(one.path) - discOfFile(other.path) ||
        one.path.localeCompare(other.path, undefined, { numeric: true }),
    );

  for (const { path, from, to } of moving) {
    if (!heirs.has(to)) {
      heirs.set(to, { path, from });
    }
  }

  const layouts = new Map<string, BookLayout>();
  const written = new Set<string>();
  let added = 0;
  let updated = 0;
  let failed = 0;
  let processed = 0;

  for (const file of changed) {
    if (isCancelled?.() === true) {
      break;
    }

    processed += 1;
    onProgress?.(processed, changed.length);

    const format = bookFormatOf(file.path);
    const explained: Message[] = [];
    const thrown: Error[] = [];
    const read = await openBookFile(file.path, undefined, (reason) => {
      explained.push(reason);
      onProblem?.(file.path, reason);
    }).catch((error: Error) => {
      thrown.push(error);

      return null;
    });
    const opened =
      read?.layout === "audio" && read.marks.length <= 1 && readMarks !== undefined
        ? await readMarks(file.path, read.durationSeconds)
            .catch(() => [])
            .then((marks) => (marks.length > 1 ? { ...read, marks } : read))
        : read;

    if (format === null || opened === null) {
      failed += 1;

      if (explained.length === 0) {
        const [error] = thrown;

        onProblem?.(
          file.path,
          (await files.accessProblemOf?.(file.path)) ??
            (error === undefined
              ? toMessage("server.books.scanBookLibrary.thatFileCouldNotBeOpened")
              : format !== null && isAudiobookFormat(format)
                ? reasonOfAudioFailure(file.path, error)
                : toMessage("server.library.unreadable.failed", { detail: error.message })),
        );
      }

      continue;
    }

    const bookPath = bookPathFor(root, file.path);
    const settled = layouts.get(bookPath);

    if (opened.layout !== "audio" && settled !== undefined && settled !== opened.layout) {
      failed += 1;
      onProblem?.(
        file.path,
        toMessage("server.books.scanBookLibrary.thatBookAlreadyReadsAnotherWay"),
      );

      continue;
    }

    if (opened.layout !== "audio") {
      layouts.set(bookPath, opened.layout);
    }

    const heir = heirs.get(bookPath);

    if (heir !== undefined) {
      heirs.delete(bookPath);
      renamed.add(heir.from);
      await store.regroup(libraryId, { path: heir.path, from: heir.from, to: bookPath });
    }

    const was = stored.get(file.path)?.bookPath;

    if (was !== undefined && was !== bookPath && !renamed.has(was)) {
      await store.regroup(libraryId, { path: file.path, from: was, to: bookPath });
    }

    if (!written.has(bookPath)) {
      const standsAlone = bookPath === file.path;
      const placed = standsAlone ? null : seriesFromPath(root, bookPath);
      const named = readBookTitleFromPath(placed?.title ?? basename(bookPath));
      const about = opened.about ?? null;
      const stated = about?.series ?? (standsAlone ? about?.title : null) ?? null;
      const byPath = standsAlone ? null : authorFromPath(root, bookPath);

      const bookId = await store.upsertBook({
        libraryId,
        path: bookPath,
        title: stated ?? named.title,
        layout: opened.layout,
        direction: directionFor(opened.layout),
        year: named.year,
        authors:
          (about?.authors ?? []).length > 0 || byPath === null ? (about?.authors ?? []) : [byPath],
        overview: about?.description ?? null,
        series: about?.partOf ?? placed?.series ?? null,
        narrators: narratorsOf(about?.narrators ?? [], bookPath),
      });

      written.add(bookPath);

      if (bookId !== null && !shelved.has(bookPath)) {
        onAdded?.({ bookId, title: named.title, year: named.year });
      }
    }

    const name = basename(file.path);
    const own =
      readChapterNumberFromPath(name) ?? (opened.layout === "audio" ? opened.track : null);
    const disc =
      bookPath === bookAboveDisc(file.path) ? discOfFolder(basename(dirname(file.path))) : null;
    const number = disc === null ? own : disc * FILES_A_DISC + (own ?? 0);

    await store.upsertChapter(libraryId, {
      bookPath,
      path: file.path,
      number: number ?? 0,
      title:
        (opened.layout === "audio" ? audiobookTitleOf({ title: opened.about?.title }) : null) ??
        readBookTitleFromPath(name).title,
      format,
      pageCount: opened.layout === "fixed" ? opened.pageCount : null,
      durationSeconds: opened.layout === "audio" ? opened.durationSeconds : null,
      marks: opened.layout === "audio" ? opened.marks : [],
      sizeBytes: file.sizeBytes,
      modifiedAtMs: file.modifiedAtMs,
    });

    if (stored.has(file.path)) {
      updated += 1;
    } else {
      added += 1;
    }
  }

  const gone = [...stored.keys()].filter(
    (path) => isInside(path) && !present.has(path) && !isUnreadable(path),
  );
  const hasVanished = within === undefined && found.length === 0 && gone.length > 0;

  if (hasVanished) {
    onProblem?.(root, toMessage("server.library.scanLibrary.nothingWasFoundWhereThisLibrary"));
  }

  const now = new Date();
  const returned = found
    .filter((file) => (stored.get(file.path)?.missingSince ?? null) !== null)
    .map((file) => file.path);

  if (returned.length > 0) {
    await store.markFound?.(libraryId, returned);
  }

  const leftOut = new Set(walked.leftOut ?? []);
  const goneForNow =
    hasVanished || store.setAside === undefined ? [] : gone.filter((path) => !leftOut.has(path));
  const newlyMissing = goneForNow.filter(
    (path) => (stored.get(path)?.missingSince ?? null) === null,
  );

  if (goneForNow.length > 0) {
    await store.setAside?.(libraryId, goneForNow, now);
  }

  const expired =
    store.listMissingSince === undefined || hasVanished || within !== undefined
      ? []
      : (
          await store.listMissingSince(libraryId, new Date(now.getTime() - KEPT_MISSING_FOR_MS))
        ).filter((path) => !isUnreadable(path));
  const setAside = new Set(goneForNow);
  const leaving = hasVanished
    ? []
    : [...new Set([...gone.filter((path) => !setAside.has(path)), ...expired])];
  const removed = leaving.length === 0 ? 0 : await store.removeByPaths(libraryId, leaving);

  if (within === undefined) {
    await store.markScanned(libraryId);
  }

  return {
    added,
    updated,
    removed,
    failed,
    missing: newlyMissing.length,
    returned: returned.length,
  };
};

export type {
  ArrivedBook,
  BookFileSystem,
  BookRow,
  BookStore,
  ChapterRow,
  ScanBookLibraryOptions,
  ScannedFile,
  StoredChapter,
};

export { bookPathFor, scanBookLibrary };
