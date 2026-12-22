import { overlayMatchedChapters } from '@ValenceServer/books/matching/overlayMatchedChapters';
import type { MatchedChapter } from '@ValenceServer/books/matching/MatchedChapter';
import type { VideoChapter } from '@ValenceContracts/schemas/VideoChapter';
import { areChaptersNamed } from './areChaptersNamed';
import { chaptersAcross } from './chaptersAcross';
import type { HeardFile } from './chaptersAcross';
import type { ChapterEdits } from './KeptEditsSchema';
import type { FoundChapters } from './KeptFoundSchema';
import { lastsAsLong } from './lastsAsLong';
import { secondsOfFiles } from './secondsOfFiles';

type BookChapterSources = {
  edits: ChapterEdits;
  matched: readonly MatchedChapter[];
  found: FoundChapters | null;
  bookNames: readonly string[];
  prefersFound: boolean;
};

/**
 * Gives an audiobook's files the chapters everybody should see: the ones typed by hand first; then
 * whichever of the files' own and the found ones an administrator chose for this book; and with
 * nothing chosen, the ones a match gave it, then the found ones where the files name none of their
 * own or the server prefers found ones. Chapters that no longer last as long as the files are passed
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
  const laid = (chapters: readonly VideoChapter[], keptLasts: number): File[] | null =>
    chapters.length > 0 && (lasts === 0 || lastsAsLong(lasts, keptLasts))
      ? overlayMatchedChapters(
          files,
          chapters.map((chapter, at) => ({
            title: chapter.title ?? '',
            startSeconds: chapter.startSeconds,
            endSeconds: at === chapters.length - 1 && lasts > 0 ? lasts : chapter.endSeconds,
          })),
        )
      : null;
  const asTheyAre = [...files];
  const edited = laid(edits.edited?.chapters ?? [], edits.edited?.lastsSeconds ?? 0);

  if (edited !== null) {
    return edited;
  }

  if (edits.use === 'files') {
    return asTheyAre;
  }

  const fromMatch = laid(matched, Math.max(0, ...matched.map((chapter) => chapter.endSeconds)));

  if (fromMatch !== null) {
    return fromMatch;
  }

  return edits.use === 'found' || prefersFound || !areChaptersNamed(own, bookNames)
    ? (laid(found?.chapters ?? [], found?.lastsSeconds ?? 0) ?? asTheyAre)
    : asTheyAre;
};

export type { BookChapterSources };

export { chooseBookChapters };
