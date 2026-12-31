import { isSameBook } from "@ValenceServer/books/isSameBook";
import type { ChapterFinder } from "@ValenceContracts/schemas/ChapterTitles";
import type { ChapterSettings } from "@ValenceContracts/schemas/ChapterSettings";
import type { VideoChapter } from "@ValenceContracts/schemas/VideoChapter";
import { areChaptersNamed } from "@ValenceServer/chapters/areChaptersNamed";
import type { AudiobookToName, EbookBeside } from "@ValenceServer/chapters/ChapterFindingStore";
import { chaptersAcross } from "@ValenceServer/chapters/chaptersAcross";
import { isUnnamedChapter } from "@ValenceServer/chapters/isUnnamedChapter";
import type { FoundChapters } from "@ValenceServer/chapters/KeptFoundSchema";
import { lastsAsLong } from "@ValenceServer/chapters/lastsAsLong";
import { secondsOfFiles } from "@ValenceServer/chapters/secondsOfFiles";
import { titleHeardIn } from "@ValenceServer/chapters/titleHeardIn";
import { titlesFromContents } from "@ValenceServer/chapters/titlesFromContents";

const LOOKED_FOR_AGAIN_AFTER_MS = 30 * 24 * 60 * 60 * 1000;

const LISTENS_FOR_SECONDS = 20;

const FAILURES_BEFORE_GIVING_UP = 3;

type AudiobookChapterMeans = {
  settings: ChapterSettings;
  readContents: (path: string) => Promise<{ title: string; depth: number }[] | null>;
  lookUp: (bookId: string) => Promise<VideoChapter[] | null>;
  hear: ((path: string, startSeconds: number, lasts: number) => Promise<string>) | null;
  isCancelled: () => boolean;
  untilResumed: () => Promise<void>;
  now: () => Date;
  onProblem: (path: string, reason: string) => void;
};

/**
 * Finds the titles of an audiobook's chapters where its files give none: first in the contents of the
 * same book as text, then in the chapter list Audible has for the recording, and last by listening to
 * how each chapter starts. Each way is tried once and remembered, and so is a chapter that could not be
 * listened to unless none could. Text added to the library later is still read, and a book left without
 * names is looked for in text and online again after a month.
 *
 * @param audiobook - The audiobook.
 * @param ebooks - Every book in the libraries that could hold the same words.
 * @param means - The ways of finding titles, and which of them are on.
 * @returns What to keep, or nothing where there is nothing new to keep.
 */
const findAudiobookChapters = async (
  audiobook: AudiobookToName,
  ebooks: readonly EbookBeside[],
  {
    settings,
    readContents,
    lookUp,
    hear,
    isCancelled,
    untilResumed,
    now,
    onProblem,
  }: AudiobookChapterMeans,
): Promise<FoundChapters | null> => {
  const { bookNames, files } = audiobook;
  const current = chaptersAcross(files);
  const lastsSeconds = secondsOfFiles(files);

  if (
    lastsSeconds === 0 ||
    (!settings.prefersFound && !audiobook.wantsFound && areChaptersNamed(current, bookNames))
  ) {
    return null;
  }

  const kept =
    audiobook.found !== null && lastsAsLong(lastsSeconds, audiobook.found.lastsSeconds)
      ? audiobook.found
      : null;

  if (kept !== null && areChaptersNamed(kept.chapters, bookNames)) {
    return null;
  }

  const isStale =
    kept === null || now().getTime() - Date.parse(kept.lookedAt) >= LOOKED_FOR_AGAIN_AFTER_MS;
  const tried = new Set<ChapterFinder>(
    (kept?.tried ?? []).filter((one) => !isStale || one === "heard"),
  );
  const keeping = (foundBy: ChapterFinder | null, chapters: VideoChapter[]): FoundChapters => ({
    foundBy,
    tried: [...tried],
    lookedAt: kept === null || isStale ? now().toISOString() : kept.lookedAt,
    lastsSeconds,
    chapters,
  });

  const unread = ebooks.filter(
    (ebook) => kept === null || isStale || Date.parse(ebook.addedAt) > Date.parse(kept.lookedAt),
  );
  const beside =
    current.length < 2
      ? undefined
      : (unread.find((ebook) => ebook.bookId === audiobook.id) ??
        unread.find((ebook) =>
          isSameBook(
            { title: ebook.title, author: ebook.authors[0] ?? null },
            audiobook.title,
            audiobook.authors,
          ),
        ));

  if (beside !== undefined) {
    const contents = await readContents(beside.path).catch(() => null);
    const titles =
      contents === null
        ? null
        : titlesFromContents(
            contents,
            current.map((chapter) => chapter.title),
            bookNames,
          );

    if (titles !== null) {
      return keeping(
        "contents",
        current.map((chapter, at) => ({ ...chapter, title: titles[at] ?? chapter.title })),
      );
    }
  }

  if (settings.looksOnline && !tried.has("catalogue")) {
    try {
      const chapters = await lookUp(audiobook.id);

      tried.add("catalogue");

      if (
        chapters !== null &&
        (areChaptersNamed(chapters, bookNames) || (current.length < 2 && chapters.length > 1))
      ) {
        return keeping("catalogue", chapters);
      }
    } catch (error) {
      onProblem(files[0]?.path ?? "", String(error));
    }
  }

  if (settings.listens && hear !== null && current.length > 1 && !tried.has("heard")) {
    const heard: VideoChapter[] = [];
    let spoken = 0;
    let failed = 0;
    let startsAt = 0;

    for (const file of files) {
      for (const chapter of chaptersAcross([file])) {
        await untilResumed();

        if (isCancelled()) {
          return null;
        }

        const lasts = Math.min(LISTENS_FOR_SECONDS, chapter.endSeconds - chapter.startSeconds);
        const said = await hear(file.path, chapter.startSeconds, lasts).catch((error: Error) => {
          onProblem(file.path, error.message);

          return null;
        });
        const title = said === null ? null : titleHeardIn(said);

        failed += said === null ? 1 : 0;
        spoken += title === null ? 0 : 1;
        heard.push({
          title: isUnnamedChapter(chapter.title, bookNames)
            ? (title ?? chapter.title)
            : chapter.title,
          startSeconds: startsAt + chapter.startSeconds,
          endSeconds: startsAt + chapter.endSeconds,
        });

        if (failed === heard.length && failed >= FAILURES_BEFORE_GIVING_UP) {
          break;
        }
      }

      if (failed === heard.length && failed >= FAILURES_BEFORE_GIVING_UP) {
        break;
      }

      startsAt += file.durationSeconds;
    }

    if (failed < heard.length) {
      tried.add("heard");

      if (spoken * 2 >= heard.length) {
        return keeping("heard", heard);
      }
    }
  }

  return kept !== null && !isStale && tried.size === kept.tried.length
    ? null
    : keeping(kept?.foundBy ?? null, kept?.chapters ?? []);
};

export type { AudiobookChapterMeans };

export { findAudiobookChapters };
