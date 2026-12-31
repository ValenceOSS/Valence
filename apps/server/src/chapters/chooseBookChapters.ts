import { t } from "@ValenceI18n/t";
import { overlayMatchedChapters } from "@ValenceServer/books/matching/overlayMatchedChapters";
import type { MatchedChapter } from "@ValenceServer/books/matching/MatchedChapter";
import type { VideoChapter } from "@ValenceContracts/schemas/VideoChapter";
import { areChaptersNamed } from "@ValenceServer/chapters/areChaptersNamed";
import { chaptersAcross } from "@ValenceServer/chapters/chaptersAcross";
import type { HeardFile } from "@ValenceServer/chapters/chaptersAcross";
import type { ChapterEdits } from "@ValenceServer/chapters/KeptEditsSchema";
import type { FoundChapters } from "@ValenceServer/chapters/KeptFoundSchema";
import { secondsOfFiles } from "@ValenceServer/chapters/secondsOfFiles";
import { stillFits } from "@ValenceServer/chapters/stillFits";

const EDITED_LEEWAY_SECONDS = 0.1;

type BookChapterSources = {
  edits: ChapterEdits;
  matched: readonly MatchedChapter[];
  found: FoundChapters | null;
  bookNames: readonly string[];
  prefersFound: boolean;
};

/**
 * What a chapter is called: its title, or its number where it has none.
 *
 * @param title - Its title, where it has one.
 * @param at - Where it comes, counting from nought.
 * @returns What to call it.
 */
const chapterNamed = (title: string | null, at: number): string =>
  title === null || title.trim() === ""
    ? t("server.books.chapterNumbered", { number: (at + 1).toString() })
    : title;

/**
 * Gives an audiobook's files the chapters everybody should see: the ones typed by hand first; then
 * whichever of the files' own and the found ones an administrator chose for this book; and with
 * nothing chosen, the ones a match gave it, then the found ones where the files name none of their
 * own or the server prefers found ones. A match that only numbers its chapters gives way to found
 * ones with names. Chapters that no longer last as long as the files are passed
 * over, as when the files were swapped for another edition.
 *
 * @param files - The book's audio files, in order.
 * @param sources - Every set of chapters kept for the book, and what is preferred.
 * @returns The files with the chosen chapters in them.
 */
const chooseBookChapters = <File extends HeardFile>(
  files: readonly File[],
  { edits, matched, found, bookNames, prefersFound }: BookChapterSources,
): File[] => {
  const own = chaptersAcross(files);
  const lasts = secondsOfFiles(files);
  const laid = (
    chapters: readonly VideoChapter[],
    keptLasts: number,
    leewaySeconds?: number,
  ): File[] | null =>
    chapters.length > 0 && stillFits(lasts, keptLasts)
      ? overlayMatchedChapters(
          files,
          chapters.map((chapter, at) => ({
            title: chapterNamed(chapter.title, at),
            startSeconds: chapter.startSeconds,
            endSeconds: at === chapters.length - 1 && lasts > 0 ? lasts : chapter.endSeconds,
          })),
          leewaySeconds,
        )
      : null;
  const asTheyAre = [...files];
  const edited = laid(
    edits.edited?.chapters ?? [],
    edits.edited?.lastsSeconds ?? 0,
    EDITED_LEEWAY_SECONDS,
  );

  if (edited !== null) {
    return edited;
  }

  if (edits.use === "files") {
    return asTheyAre;
  }

  const fromMatch = laid(matched, Math.max(0, ...matched.map((chapter) => chapter.endSeconds)));

  const fromFinding = laid(found?.chapters ?? [], found?.lastsSeconds ?? 0);
  const isBetterNamed =
    areChaptersNamed(found?.chapters ?? [], bookNames) && !areChaptersNamed(matched, bookNames);

  if (fromMatch !== null && (fromFinding === null || !isBetterNamed)) {
    return fromMatch;
  }

  return edits.use === "found" || prefersFound || !areChaptersNamed(own, bookNames)
    ? (fromFinding ?? asTheyAre)
    : (fromMatch ?? asTheyAre);
};

export type { BookChapterSources };

export { chooseBookChapters };
