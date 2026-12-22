import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import { aMigratedDatabase } from '#dialect/aMigratedDatabase';
import { book, bookChapter, library, mediaItem } from '#dialect/Schema';
import { CHAPTER_SETTINGS_DEFAULTS } from '@ValenceContracts/schemas/ChapterSettings';
import { createDatabaseBookService } from '@ValenceServer/books/createDatabaseBookService';
import { aMediaItemRow } from '@ValenceServer/testing/aMediaItemRow';
import { createDatabaseChapterTitles } from './createDatabaseChapterTitles';

const STARTING_DATABASE_MS = 60_000;

/**
 * Chapter titles over a fresh database holding an audiobook of two unnamed tracks, a film with
 * chapters and one without.
 *
 * @returns The service, and the database.
 */
const aService = async () => {
  const db = await aMigratedDatabase();

  await db.insert(library).values({ id: 'lib', name: 'Everything', kind: 'books', path: '/lib' });
  await db.insert(book).values({
    id: 'book',
    libraryId: 'lib',
    path: '/lib/Harbour Lights',
    title: 'Harbour Lights',
    layout: 'audio',
    direction: 'leftToRight',
  });
  await db.insert(bookChapter).values(
    [1, 2].map((number) => ({
      id: `track${number.toString()}`,
      bookId: 'book',
      path: `/lib/Harbour Lights/${number.toString()}.mp3`,
      title: `Track ${number.toString()}`,
      number,
      format: 'mp3',
      sizeBytes: 1,
      pageCount: 0,
      modifiedAtMs: 0,
      durationSeconds: 100,
    })),
  );
  await db.insert(mediaItem).values([
    {
      ...aMediaItemRow('film', 'lib'),
      chapters: [{ title: 'Opening', startSeconds: 0, endSeconds: 90 }],
    },
    { ...aMediaItemRow('bare', 'lib') },
  ]);

  return {
    db,
    service: createDatabaseChapterTitles(db, () => Promise.resolve(CHAPTER_SETTINGS_DEFAULTS)),
  };
};

const FOUND = {
  foundBy: 'catalogue' as const,
  tried: ['catalogue' as const],
  lookedAt: '2026-12-22T00:00:00.000Z',
  lastsSeconds: 200,
  chapters: [
    { title: 'Dawn', startSeconds: 0, endSeconds: 100 },
    { title: 'Dusk', startSeconds: 100, endSeconds: 200 },
  ],
};

describe('createDatabaseChapterTitles', () => {
  it(
    'shows an audiobook’s found titles, and typed ones over them until they are given up',
    async () => {
      const { db, service } = await aService();

      await service.keepForBook('book', FOUND);
      await expect(service.ofBook('book')).resolves.toMatchObject({
        chapters: FOUND.chapters,
        use: 'automatic',
        isEdited: false,
        foundBy: 'catalogue',
      });

      await expect(
        service.saveBook('book', { use: 'automatic', titles: ['Daybreak', null] }),
      ).resolves.toMatchObject({
        isEdited: true,
        chapters: [{ title: 'Daybreak' }, { title: 'Dusk' }],
      });

      const read = await createDatabaseBookService(db, '/tmp').read('book');

      expect(read?.chapters.map((chapter) => chapter.title)).toEqual(['Daybreak', 'Dusk']);
      await expect(service.audiobookIds()).resolves.toEqual(['book']);
      await expect(service.audiobook('book')).resolves.toBeNull();

      await expect(service.saveBook('book', { use: 'files', titles: null })).resolves.toMatchObject(
        { isEdited: false, chapters: [{ title: 'Track 1' }, { title: 'Track 2' }] },
      );
    },
    STARTING_DATABASE_MS,
  );

  it(
    'looks again for a book whose files were replaced by another edition',
    async () => {
      const { db, service } = await aService();

      await service.saveBook('book', { use: 'automatic', titles: ['One', 'Two'] });
      await db.update(bookChapter).set({ durationSeconds: 300 });

      await expect(service.ofBook('book')).resolves.toMatchObject({
        isEdited: false,
        chapters: [{ title: 'Track 1' }, { title: 'Track 2' }],
      });
      await expect(service.audiobook('book')).resolves.toMatchObject({ id: 'book' });
    },
    STARTING_DATABASE_MS,
  );

  it(
    'refuses titles for a different number of chapters, and things that are not there',
    async () => {
      const { service } = await aService();

      await expect(service.saveBook('book', { use: 'automatic', titles: ['One'] })).resolves.toBe(
        'countDiffers',
      );
      await expect(service.saveMedia('nothing', { use: 'files', titles: null })).resolves.toBe(
        'unknown',
      );
      await expect(service.ofBook('nothing')).resolves.toBeNull();
    },
    STARTING_DATABASE_MS,
  );

  it(
    'keeps a film’s typed titles beside its own chapters, and lists only the films without any',
    async () => {
      const { db, service } = await aService();

      await expect(
        service.saveMedia('film', { use: 'automatic', titles: ['The Harbour'] }),
      ).resolves.toMatchObject({ isEdited: true, chapters: [{ title: 'The Harbour' }] });

      const [row] = await db
        .select({ chapters: mediaItem.chapters })
        .from(mediaItem)
        .where(eq(mediaItem.id, 'film'));

      expect(row?.chapters).toEqual([{ title: 'Opening', startSeconds: 0, endSeconds: 90 }]);
      expect((await service.videos(true)).map((video) => video.id)).toEqual(['bare']);
      await expect(service.videos(false)).resolves.toEqual([]);

      await service.saveMedia('film', { use: 'found', titles: null });
      expect((await service.videos(false)).map((video) => video.id)).toEqual(['film']);
    },
    STARTING_DATABASE_MS,
  );
});
