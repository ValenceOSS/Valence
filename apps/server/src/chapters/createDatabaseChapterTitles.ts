import { and, asc, eq, gt, inArray, isNotNull, isNull } from 'drizzle-orm';
import { z } from 'zod';
import { AUDIOBOOK_FORMATS, ChapterMarkSchema } from '@ValenceContracts/schemas/Book';
import { VideoChapterListSchema } from '@ValenceContracts/schemas/VideoChapter';
import { isStillThere } from '@ValenceServer/visibility/isStillThere';
import { book, bookChapter, mediaItem } from '#dialect/Schema';
import type { AnyValenceDatabase } from '#dialect/AnyValenceDatabase';
import type { ChapterSettings } from '@ValenceContracts/schemas/ChapterSettings';
import type { ChapterTitles, SaveChapterTitles } from '@ValenceContracts/schemas/ChapterTitles';
import { chaptersAcross } from './chaptersAcross';
import { chooseBookChapters } from './chooseBookChapters';
import { chooseVideoChapters } from './chooseVideoChapters';
import { editsWith } from './editsWith';
import { KeptEditsSchema } from './KeptEditsSchema';
import { KeptFoundSchema } from './KeptFoundSchema';
import type { ChapterEdits } from './KeptEditsSchema';
import { lastsAsLong } from './lastsAsLong';
import { secondsOfFiles } from './secondsOfFiles';
import type { ChapterFindingStore, VideoToSplit } from './ChapterFindingStore';
import type { ChapterTitlesService } from './ChapterTitlesService';

const MarksSchema = z.array(ChapterMarkSchema).catch([]);

const NamesSchema = z.array(z.string()).catch([]);

const VIDEOS_READ_AT_ONCE = 500;

const NOTHING_CHOSEN: ChapterEdits = { use: 'automatic', edited: null };

/**
 * Whether chapters kept for something still line up with it, taken as so where its length is not
 * known.
 *
 * @param lastsSeconds - How long it lasts.
 * @param keptSeconds - How long it lasted when they were kept.
 * @returns Whether they do.
 */
const fits = (lastsSeconds: number, keptSeconds: number): boolean =>
  lastsSeconds === 0 || lastsAsLong(lastsSeconds, keptSeconds);

/**
 * What an administrator chose and typed, without typed titles its files no longer last as long as.
 *
 * @param kept - What the database holds.
 * @param lastsSeconds - How long the files last.
 * @returns What still stands.
 */
const standingEdits = (
  kept: (typeof book.$inferSelect)['chapterEdits'],
  lastsSeconds: number,
): ChapterEdits => {
  const edits = KeptEditsSchema.parse(kept);

  return edits.edited !== null && !fits(lastsSeconds, edits.edited.lastsSeconds)
    ? { ...edits, edited: null }
    : edits;
};

/**
 * Keeps the chapter titles of audiobooks, films and episodes in the database: reads them as everybody
 * sees them, keeps what an administrator typed or chose, and hands the search for titles what still
 * wants some. What is kept sits beside the chapters the files mark, which are never changed.
 *
 * @param db - The database.
 * @param readSettings - Reads which chapters the server prefers.
 * @returns The service, and the store the search for titles works through.
 */
const createDatabaseChapterTitles = (
  db: AnyValenceDatabase,
  readSettings: () => Promise<ChapterSettings>,
): ChapterTitlesService & ChapterFindingStore => {
  /**
   * A book with its audio files and every set of chapters kept for it.
   *
   * @param bookId - The book.
   * @returns It, or nothing where there is no such book or nothing in it to listen to.
   */
  const readBook = async (bookId: string) => {
    const [row] = await db
      .select({
        title: book.title,
        seriesName: book.seriesName,
        authors: book.authors,
        matchedChapters: book.matchedChapters,
        foundChapters: book.foundChapters,
        chapterEdits: book.chapterEdits,
      })
      .from(book)
      .where(eq(book.id, bookId))
      .limit(1);
    const files = (
      await db
        .select({
          path: bookChapter.path,
          title: bookChapter.title,
          durationSeconds: bookChapter.durationSeconds,
          marks: bookChapter.marks,
        })
        .from(bookChapter)
        .where(
          and(
            eq(bookChapter.bookId, bookId),
            inArray(bookChapter.format, [...AUDIOBOOK_FORMATS]),
            isNull(bookChapter.missingSince),
          ),
        )
        .orderBy(asc(bookChapter.number))
    ).map((file) => ({ ...file, marks: MarksSchema.parse(file.marks) }));

    if (row === undefined || files.length === 0) {
      return null;
    }

    const { prefersFound } = await readSettings();
    const lastsSeconds = secondsOfFiles(files);
    const matched = MarksSchema.parse(row.matchedChapters);
    const isMatched =
      matched.length > 0 && fits(lastsSeconds, Math.max(...matched.map((one) => one.endSeconds)));
    const found = KeptFoundSchema.parse(row.foundChapters);
    const sources = {
      matched,
      found,
      prefersFound,
      bookNames: [row.title, ...(row.seriesName === null ? [] : [row.seriesName])],
    };

    return {
      toName: {
        id: bookId,
        title: row.title,
        bookNames: sources.bookNames,
        authors: NamesSchema.parse(row.authors),
        files: files.map((file) => ({ ...file, durationSeconds: file.durationSeconds ?? 0 })),
        found,
      },
      isMatched,
      lastsSeconds,
      edits: standingEdits(row.chapterEdits, lastsSeconds),
      foundBy: isMatched ? 'catalogue' : (found?.foundBy ?? null),
      choose: (edits: ChapterEdits) =>
        chaptersAcross(chooseBookChapters(files, { ...sources, edits })),
    };
  };

  /**
   * A film or episode with every set of chapters kept for it.
   *
   * @param mediaId - The film or episode.
   * @returns It, or nothing where there is no such item.
   */
  const readMedia = async (mediaId: string) => {
    const [row] = await db
      .select({
        durationSeconds: mediaItem.durationSeconds,
        chapters: mediaItem.chapters,
        foundChapters: mediaItem.foundChapters,
        chapterEdits: mediaItem.chapterEdits,
      })
      .from(mediaItem)
      .where(eq(mediaItem.id, mediaId))
      .limit(1);

    if (row === undefined) {
      return null;
    }

    const { splitsAtScenes } = await readSettings();
    const own = VideoChapterListSchema.catch([]).parse(row.chapters);
    const found = KeptFoundSchema.parse(row.foundChapters);

    return {
      lastsSeconds: row.durationSeconds,
      edits: standingEdits(row.chapterEdits, row.durationSeconds),
      foundBy: found?.foundBy ?? null,
      choose: (edits: ChapterEdits) =>
        chooseVideoChapters(own, {
          lastsSeconds: row.durationSeconds,
          edits,
          found,
          splitsAtScenes,
        }),
    };
  };

  /**
   * Describes a title's chapters as an administrator edits them.
   *
   * @param held - The title, as read.
   * @returns Its chapters and where they come from, or nothing where there is no such title.
   */
  const describe = (held: Awaited<ReturnType<typeof readMedia>>): ChapterTitles | null =>
    held === null
      ? null
      : {
          chapters: held.choose(held.edits),
          use: held.edits.use,
          isEdited: held.edits.edited !== null,
          foundBy: held.foundBy,
        };

  /**
   * What to keep of a change to a title's chapters.
   *
   * @param held - The title, as read.
   * @param change - The change.
   * @returns What to keep, or nothing where there is not a title for every chapter.
   */
  const editsFor = (
    held: NonNullable<Awaited<ReturnType<typeof readMedia>>>,
    change: SaveChapterTitles,
  ): ChapterEdits | null =>
    editsWith(
      {
        beneath: held.choose({ ...NOTHING_CHOSEN, use: change.use }),
        shown: held.choose({ ...held.edits, use: change.use }),
        lastsSeconds: held.lastsSeconds,
      },
      change,
    );

  const ofBook = async (bookId: string) => describe(await readBook(bookId));

  const ofMedia = async (mediaId: string) => describe(await readMedia(mediaId));

  return {
    ofBook,

    ofMedia,

    saveBook: async (bookId, change) => {
      const held = await readBook(bookId);

      if (held === null) {
        return 'unknown';
      }

      const edits = editsFor(held, change);

      if (edits === null) {
        return 'countDiffers';
      }

      await db.update(book).set({ chapterEdits: edits }).where(eq(book.id, bookId));

      return (await ofBook(bookId)) ?? 'unknown';
    },

    saveMedia: async (mediaId, change) => {
      const held = await readMedia(mediaId);

      if (held === null) {
        return 'unknown';
      }

      const edits = editsFor(held, change);

      if (edits === null) {
        return 'countDiffers';
      }

      await db.update(mediaItem).set({ chapterEdits: edits }).where(eq(mediaItem.id, mediaId));

      return (await ofMedia(mediaId)) ?? 'unknown';
    },

    audiobookIds: async () =>
      (
        await db
          .selectDistinct({ id: bookChapter.bookId })
          .from(bookChapter)
          .where(
            and(
              inArray(bookChapter.format, [...AUDIOBOOK_FORMATS]),
              isNull(bookChapter.missingSince),
            ),
          )
          .orderBy(asc(bookChapter.bookId))
      ).map((row) => row.id),

    audiobook: async (bookId) => {
      const held = await readBook(bookId);

      return held === null ||
        held.edits.edited !== null ||
        held.edits.use === 'files' ||
        held.isMatched
        ? null
        : { ...held.toName, wantsFound: held.edits.use === 'found' };
    },

    ebooks: async () =>
      (
        await db
          .select({
            bookId: book.id,
            path: bookChapter.path,
            title: book.title,
            authors: book.authors,
            addedAt: bookChapter.addedAt,
          })
          .from(bookChapter)
          .innerJoin(book, eq(book.id, bookChapter.bookId))
          .where(and(eq(bookChapter.format, 'epub'), isNull(bookChapter.missingSince)))
          .orderBy(asc(book.id), asc(bookChapter.number))
      ).map((row) => ({
        ...row,
        authors: NamesSchema.parse(row.authors),
        addedAt: row.addedAt.toISOString(),
      })),

    videos: async (splitsAll) => {
      const wanted: VideoToSplit[] = [];
      let after = '';

      for (;;) {
        const page = await db
          .select({
            id: mediaItem.id,
            path: mediaItem.path,
            durationSeconds: mediaItem.durationSeconds,
            chapters: mediaItem.chapters,
            foundChapters: mediaItem.foundChapters,
            chapterEdits: mediaItem.chapterEdits,
          })
          .from(mediaItem)
          .where(
            and(
              gt(mediaItem.id, after),
              isNull(mediaItem.extraKind),
              isStillThere(),
              splitsAll ? undefined : isNotNull(mediaItem.chapterEdits),
            ),
          )
          .orderBy(asc(mediaItem.id))
          .limit(VIDEOS_READ_AT_ONCE);

        for (const { id, path, durationSeconds, ...row } of page) {
          const { use } = KeptEditsSchema.parse(row.chapterEdits);
          const hasOwn = VideoChapterListSchema.catch([]).parse(row.chapters).length > 0;

          if (use === 'found' || (splitsAll && use === 'automatic' && !hasOwn)) {
            wanted.push({
              id,
              path,
              durationSeconds,
              found: KeptFoundSchema.parse(row.foundChapters),
            });
          }
        }

        const last = page.at(-1);

        if (last === undefined || page.length < VIDEOS_READ_AT_ONCE) {
          return wanted;
        }

        after = last.id;
      }
    },

    keepForBook: async (bookId, found) => {
      await db.update(book).set({ foundChapters: found }).where(eq(book.id, bookId));
    },

    keepForMedia: async (mediaId, found) => {
      await db.update(mediaItem).set({ foundChapters: found }).where(eq(mediaItem.id, mediaId));
    },
  };
};

export { createDatabaseChapterTitles };
