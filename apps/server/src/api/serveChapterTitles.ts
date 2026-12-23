import { SETTINGS_FOLD_WITHIN_MS } from '@ValenceServer/audit/SETTINGS_FOLD_WITHIN_MS';
import {
  readBookChapterTitlesRoute,
  readChapterSetupRoute,
  readMediaChapterTitlesRoute,
  saveBookChapterTitlesRoute,
  saveChapterSetupRoute,
  saveMediaChapterTitlesRoute,
} from '@ValenceServer/routes/ChapterTitlesRoute';
import type { AppContext } from '@ValenceServer/api/AppContext';
import type { ChapterSetup } from '@ValenceContracts/schemas/ChapterSettings';
import type { OpenAPIHono } from '@hono/zod-openapi';
import { refuse } from '@ValenceI18n/refuse';

const NOT_FOR_YOU = refuse('common.thatIsForAdministrators');

const NO_SUCH_BOOK = refuse('error.common.noSuchBook');

const NO_SUCH_MEDIA = refuse('error.common.noSuchMediaItem');

const COUNT_DIFFERS = refuse('error.chapters.theChaptersHaveChanged');

/**
 * Registers the endpoints chapter titles are edited through: an administrator's settings for how they
 * are found, and for one audiobook, film or episode, its titles and which set of them it uses.
 *
 * @param app - The application to register them on.
 * @param context - What they are answered with.
 */
const serveChapterTitles = (app: OpenAPIHono, context: AppContext): void => {
  const { settings, requires, recordAudit, canListenForChapters, chapterTitles, onChaptersWanted } =
    context;
  const mayEdit = (headers: Headers): Promise<boolean> => requires(headers, 'media.override');

  const describeSetup = async (): Promise<ChapterSetup> => ({
    ...(await settings.read()).chapters,
    canListen: await canListenForChapters().catch(() => false),
  });

  app.openapi(readChapterSetupRoute, async (asked) =>
    (await requires(asked.req.raw.headers, 'server.settings'))
      ? asked.json(await describeSetup(), 200)
      : asked.json(NOT_FOR_YOU, 403),
  );

  app.openapi(saveChapterSetupRoute, async (asked) => {
    if (!(await requires(asked.req.raw.headers, 'server.settings'))) {
      return asked.json(NOT_FOR_YOU, 403);
    }

    await settings.write({ chapters: asked.req.valid('json') });
    await recordAudit(
      asked,
      'settings.changed',
      null,
      { settings: 'chapters' },
      { foldWithinMs: SETTINGS_FOLD_WITHIN_MS },
    );
    onChaptersWanted();

    return asked.json(await describeSetup(), 200);
  });

  app.openapi(readBookChapterTitlesRoute, async (asked) => {
    if (chapterTitles === undefined || !(await mayEdit(asked.req.raw.headers))) {
      return asked.json(NOT_FOR_YOU, 404);
    }

    const titles = await chapterTitles.ofBook(asked.req.valid('param').bookId);

    return titles === null ? asked.json(NO_SUCH_BOOK, 404) : asked.json(titles, 200);
  });

  app.openapi(saveBookChapterTitlesRoute, async (asked) => {
    if (chapterTitles === undefined || !(await mayEdit(asked.req.raw.headers))) {
      return asked.json(NOT_FOR_YOU, 404);
    }

    const saved = await chapterTitles.saveBook(
      asked.req.valid('param').bookId,
      asked.req.valid('json'),
    );

    if (saved === 'countDiffers') {
      return asked.json(COUNT_DIFFERS, 409);
    }

    if (saved === 'unknown') {
      return asked.json(NO_SUCH_BOOK, 404);
    }

    if (saved.use === 'found' && saved.foundBy === null) {
      onChaptersWanted();
    }

    return asked.json(saved, 200);
  });

  app.openapi(readMediaChapterTitlesRoute, async (asked) => {
    if (chapterTitles === undefined || !(await mayEdit(asked.req.raw.headers))) {
      return asked.json(NOT_FOR_YOU, 404);
    }

    const titles = await chapterTitles.ofMedia(asked.req.valid('param').mediaId);

    return titles === null ? asked.json(NO_SUCH_MEDIA, 404) : asked.json(titles, 200);
  });

  app.openapi(saveMediaChapterTitlesRoute, async (asked) => {
    if (chapterTitles === undefined || !(await mayEdit(asked.req.raw.headers))) {
      return asked.json(NOT_FOR_YOU, 404);
    }

    const saved = await chapterTitles.saveMedia(
      asked.req.valid('param').mediaId,
      asked.req.valid('json'),
    );

    if (saved === 'countDiffers') {
      return asked.json(COUNT_DIFFERS, 409);
    }

    if (saved === 'unknown') {
      return asked.json(NO_SUCH_MEDIA, 404);
    }

    if (saved.use === 'found' && saved.foundBy === null) {
      onChaptersWanted();
    }

    return asked.json(saved, 200);
  });
};

export { serveChapterTitles };
