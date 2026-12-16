import { registerBookDeviceRoutes } from '@ValenceServer/books/registerBookDeviceRoutes';
import {
  listBooksRoute,
  findBooksRoute,
  forgetBookReadingRoute,
  forgetReadingRoute,
  listReadingRoute,
  readBookContentsRoute,
  readBookCoverRoute,
  readBookDocumentRoute,
  readBookPageRoute,
  readBookResourceRoute,
  readBookTextRoute,
  readBookRoute,
  readReadingProgressRoute,
  saveBookmarkRoute,
  saveReadingProgressRoute,
  listBookmarksRoute,
  forgetBookmarkRoute,
} from '@ValenceServer/routes/BookRoute';
import { registerListeningRoutes } from '@ValenceServer/books/registerListeningRoutes';
import type { AppContext } from '@ValenceServer/api/AppContext';
import type { OpenAPIHono } from '@hono/zod-openapi';
import { refuse } from '@ValenceI18n/refuse';
import { screenTimeRefusalFor } from '@ValenceServer/screenTime/screenTimeRefusalFor';
import { narrowAsAsked } from '@ValenceServer/images/narrowAsAsked';
import { coverTagOf } from '@ValenceServer/books/coverTagOf';
import { say } from '@ValenceI18n/say';

/**
 * Registers the book endpoints.
 *
 * @param app - The application to register them on.
 * @param context - What they are answered with.
 */
const serveBook = (app: OpenAPIHono, context: AppContext): void => {
  const {
    books,
    streamBookFile,
    viewerOf,
    bookInReach,
    readProfileId,
    bookDevices,
    bookStandings,
    screenTimeClock,
  } = context;

  app.openapi(findBooksRoute, async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);

    if (viewer === null || books === undefined) {
      return context.json(refuse('error.common.nobodyIsSignedIn'), 401);
    }

    const { search, ids, limit } = context.req.valid('query');

    return context.json(
      {
        books: await books.find(viewer, {
          limit,
          ...(search === undefined ? {} : { search }),
          ...(ids === undefined ? {} : { ids }),
        }),
      },
      200,
    );
  });

  app.openapi(listReadingRoute, async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);
    const profileId = await readProfileId(context.req.raw.headers);

    if (viewer === null || profileId === null || books === undefined) {
      return context.json(refuse('error.common.nobodyIsSignedIn'), 401);
    }

    return context.json(
      { readings: await books.listReading(viewer, profileId, context.req.valid('query').limit) },
      200,
    );
  });

  app.openapi(forgetReadingRoute, async (context) => {
    const profileId = await readProfileId(context.req.raw.headers);

    if (profileId === null || books === undefined) {
      return context.json(refuse('error.common.nobodyIsSignedIn'), 401);
    }

    await books.forgetReading(profileId);

    return context.body(null, 204);
  });

  app.openapi(forgetBookReadingRoute, async (context) => {
    const profileId = await readProfileId(context.req.raw.headers);

    if (profileId === null || books === undefined) {
      return context.json(refuse('error.common.nobodyIsSignedIn'), 401);
    }

    await books.forgetReading(profileId, context.req.valid('param').bookId);

    return context.body(null, 204);
  });

  app.openapi(listBooksRoute, async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);

    if (viewer === null || books === undefined) {
      return context.json(refuse('error.common.nobodyIsSignedIn'), 401);
    }

    return context.json(
      { books: await books.find(viewer, { libraryId: context.req.valid('param').libraryId }) },
      200,
    );
  });

  app.openapi(readBookRoute, async (context) => {
    const { bookId } = context.req.valid('param');
    const found =
      books === undefined || !(await bookInReach(context.req.raw.headers, bookId))
        ? null
        : await books.read(bookId);

    return found === null
      ? context.json(refuse('error.common.noSuchBook'), 404)
      : context.json(found, 200);
  });

  app.openapi(readBookCoverRoute, async (context) => {
    const { bookId } = context.req.valid('param');
    const cover =
      books === undefined || !(await bookInReach(context.req.raw.headers, bookId))
        ? null
        : await books.readCover(bookId);

    if (cover === null) {
      return context.json(refuse('error.book.noCoverForThatBook'), 404);
    }

    const size = context.req.valid('query').size;
    const tag = coverTagOf(cover.bytes, size);
    const kept = { etag: tag, 'cache-control': 'public, no-cache' };

    if (context.req.header('if-none-match') === tag) {
      return context.body(null, 304, kept);
    }

    const narrowed = await narrowAsAsked(cover.bytes, size);

    return context.body((narrowed ?? cover.bytes).slice().buffer, 200, {
      ...kept,
      'content-type': narrowed === null ? cover.contentType : 'image/webp',
    });
  });

  /**
   * The refusal to answer a request for a page of a book with where its reader's screen time is
   * up or it is bedtime, or nothing where they may read on.
   *
   * @param headers - The request's headers.
   * @param bookId - The book.
   * @returns The refusal, or nothing.
   */
  const overScreenTime = async (headers: Headers, bookId: string) =>
    screenTimeRefusalFor(screenTimeClock, await readProfileId(headers), null, 'reading', bookId);

  app.openapi(readBookPageRoute, async (context) => {
    const { bookId, chapterId, page } = context.req.valid('param');
    const refusal = await overScreenTime(context.req.raw.headers, bookId);

    if (refusal !== null) {
      return Response.json(refusal, { status: 403 });
    }

    const { width } = context.req.valid('query');
    const read =
      books === undefined || !(await bookInReach(context.req.raw.headers, bookId, chapterId))
        ? null
        : await books.readPage(chapterId, page, width);

    if (read === null) {
      return context.json(refuse('error.book.noSuchPage'), 404);
    }

    return context.body(read.bytes.slice().buffer, 200, {
      'content-type': read.contentType,
      'cache-control': say('server.book.privateMaxAge604800Immutable'),
    });
  });

  app.openapi(readBookContentsRoute, async (context) => {
    const { bookId, chapterId } = context.req.valid('param');
    const contents =
      books === undefined || !(await bookInReach(context.req.raw.headers, bookId, chapterId))
        ? null
        : await books.readContents(chapterId);

    return contents === null
      ? context.json(refuse('error.book.thatIsNotABookThat'), 404)
      : context.json(contents, 200);
  });

  app.openapi(readBookDocumentRoute, async (context) => {
    const { bookId, chapterId } = context.req.valid('param');
    const refusal = await overScreenTime(context.req.raw.headers, bookId);

    if (refusal !== null) {
      return Response.json(refusal, { status: 403 });
    }

    const document =
      books === undefined || !(await bookInReach(context.req.raw.headers, bookId, chapterId))
        ? null
        : await books.readDocument(
            chapterId,
            context.req.valid('query').part,
            (href) =>
              `/api/books/${bookId}/chapters/${chapterId}/resource?href=${encodeURIComponent(href)}`,
          );

    if (document === null) {
      return context.json(refuse('error.book.noSuchPartOfThatBook'), 404);
    }

    return context.body(document, 200, {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'private, max-age=3600',
    });
  });

  app.openapi(readBookTextRoute, async (context) => {
    const { bookId, chapterId } = context.req.valid('param');
    const refusal = await overScreenTime(context.req.raw.headers, bookId);

    if (refusal !== null) {
      return Response.json(refusal, { status: 403 });
    }

    const { from, html } = context.req.valid('query');
    const lines =
      books === undefined || !(await bookInReach(context.req.raw.headers, bookId, chapterId))
        ? null
        : await books.readText(
            chapterId,
            from ?? 0,
            html === 'true',
            (href) =>
              `/api/books/${bookId}/chapters/${chapterId}/resource?href=${encodeURIComponent(href)}`,
          );

    if (lines === null) {
      return context.json(refuse('error.book.thatIsNotABookThat'), 404);
    }

    const encoder = new TextEncoder();
    const reading = lines[Symbol.asyncIterator]();

    return new Response(
      new ReadableStream<Uint8Array>({
        pull: async (controller) => {
          const next = await reading.next();

          if (next.done === true) {
            controller.close();

            return;
          }

          controller.enqueue(encoder.encode(`${JSON.stringify(next.value)}\n`));
        },
        cancel: async () => {
          await reading.return?.(undefined);
        },
      }),
      {
        status: 200,
        headers: {
          'content-type': 'application/x-ndjson; charset=utf-8',
          'cache-control': 'private, no-transform',
          'x-accel-buffering': 'no',
        },
      },
    );
  });

  app.openapi(readBookResourceRoute, async (context) => {
    const { bookId, chapterId } = context.req.valid('param');
    const read =
      books === undefined || !(await bookInReach(context.req.raw.headers, bookId, chapterId))
        ? null
        : await books.readResource(chapterId, context.req.valid('query').href);

    if (read === null) {
      return context.json(refuse('error.book.thatIsNotInThisBook'), 404);
    }

    return context.body(read.bytes.slice().buffer, 200, {
      'content-type': read.contentType,
      'cache-control': say('server.book.privateMaxAge604800Immutable'),
    });
  });

  if (bookDevices !== undefined) {
    registerBookDeviceRoutes(app, { devices: bookDevices, viewerOf });
  }

  if (books !== undefined && streamBookFile !== undefined) {
    registerListeningRoutes(app, {
      books,
      viewerOf,
      profileOf: readProfileId,
      isInReach: bookInReach,
      streamFile: streamBookFile,
      standings: bookStandings,
      refusalToPlay: async (headers, chapterId) =>
        screenTimeRefusalFor(
          screenTimeClock,
          await readProfileId(headers),
          null,
          'books',
          chapterId,
        ),
    });
  }

  app.openapi(saveReadingProgressRoute, async (context) => {
    const profileId = await readProfileId(context.req.raw.headers);
    const { bookId, chapterId } = context.req.valid('param');

    if (profileId === null || books === undefined) {
      return context.json(refuse('error.common.nobodyIsSignedIn'), 404);
    }

    if (!(await bookInReach(context.req.raw.headers, bookId, chapterId))) {
      return context.json(refuse('error.book.noSuchChapter'), 404);
    }

    const saved = await books.saveProgress(profileId, chapterId, context.req.valid('json'));

    return saved ? context.body(null, 204) : context.json(refuse('error.book.noSuchChapter'), 404);
  });

  app.openapi(listBookmarksRoute, async (context) => {
    const profileId = await readProfileId(context.req.raw.headers);

    if (profileId === null || books === undefined) {
      return context.json(refuse('error.common.nobodyIsSignedIn'), 401);
    }

    const { bookId } = context.req.valid('param');

    return context.json(
      {
        bookmarks: (await bookInReach(context.req.raw.headers, bookId))
          ? await books.readBookmarks(profileId, bookId)
          : [],
      },
      200,
    );
  });

  app.openapi(saveBookmarkRoute, async (context) => {
    const profileId = await readProfileId(context.req.raw.headers);

    if (profileId === null || books === undefined) {
      return context.json(refuse('error.common.nobodyIsSignedIn'), 401);
    }

    const { bookId, bookmarkId } = context.req.valid('param');
    const where = context.req.valid('json');

    if (!(await bookInReach(context.req.raw.headers, bookId, where.chapterId))) {
      return context.json(refuse('error.book.noSuchChapter'), 404);
    }

    const saved = await books.saveBookmark(profileId, bookmarkId, where);

    return saved ? context.body(null, 204) : context.json(refuse('error.book.noSuchChapter'), 404);
  });

  app.openapi(forgetBookmarkRoute, async (context) => {
    const profileId = await readProfileId(context.req.raw.headers);

    if (profileId === null || books === undefined) {
      return context.json(refuse('error.common.nobodyIsSignedIn'), 401);
    }

    await books.forgetBookmark(profileId, context.req.valid('param').bookmarkId);

    return context.body(null, 204);
  });

  app.openapi(readReadingProgressRoute, async (context) => {
    const profileId = await readProfileId(context.req.raw.headers);

    if (profileId === null || books === undefined) {
      return context.json(refuse('error.common.nobodyIsSignedIn'), 401);
    }

    const { bookId } = context.req.valid('param');

    return context.json(
      {
        progress: (await bookInReach(context.req.raw.headers, bookId))
          ? await books.readProgress(profileId, bookId)
          : [],
      },
      200,
    );
  });
};

export { serveBook };
