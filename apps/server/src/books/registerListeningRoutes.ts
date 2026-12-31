import { isAudiobookFormat } from "@ValenceContracts/schemas/Book";
import {
  forgetBookStandingRoute,
  listBookStandingsRoute,
  saveBookStandingRoute,
  forgetListeningRoute,
  listListeningRoute,
  readListeningRoute,
  saveListeningRoute,
  streamChapterAudioRoute,
} from "@ValenceServer/routes/ListeningRoute";
import type { OpenAPIHono } from "@hono/zod-openapi";
import type { BookFormat } from "@ValenceContracts/schemas/Book";
import type { TranscoderStreamedFile } from "@ValenceServer/transcoder/TranscoderClient";
import type { Viewer } from "@ValenceServer/visibility/Viewer";
import type { BookService } from "@ValenceServer/books/createDatabaseBookService";
import type { BookStandingStore } from "@ValenceServer/books/standings/BookStandingStore";
import { refuse } from "@ValenceI18n/refuse";
import type { RefusalBody } from "@ValenceI18n/RefusalBody";

type ListeningRouteOptions = {
  books: BookService;
  viewerOf: (headers: Headers) => Promise<Viewer | null>;
  profileOf: (headers: Headers) => Promise<string | null>;
  isInReach: (headers: Headers, bookId: string, chapterId?: string) => Promise<boolean>;
  streamFile: (path: string, range: string | null) => Promise<TranscoderStreamedFile | null>;
  standings?: BookStandingStore | undefined;
  refusalToPlay?: (headers: Headers, chapterId: string) => Promise<RefusalBody | null>;
};

const NOBODY = refuse("error.common.nobodyIsSignedIn");

const SOUNDS: Partial<Record<BookFormat, string>> = {
  m4b: "audio/mp4",
  m4a: "audio/mp4",
  aac: "audio/mp4",
  mp3: "audio/mpeg",
  ogg: "audio/ogg",
  opus: "audio/ogg",
  flac: "audio/flac",
};

/**
 * Serves listening to an audiobook: each of its tracks from anywhere in it, as a browser's audio
 * element asks — a range at a time, so moving through a twenty-hour book costs nothing — and where
 * each profile has got to, a place a book, so a listener carries on from any device.
 *
 * A track is named by the kind of sound it is rather than by whatever the file serving it guesses,
 * since an m4b is AAC in an MP4 however little a file server knows the name.
 *
 * @param app - The application to add the routes to.
 * Where a profile has left a book is kept beside where it has got to: finished, put aside for later,
 * or only taken out of the rows of what it is partway through.
 *
 * @param options - The books, who is asking and whether they may, how a file is read, and where
 *   each profile has left its books.
 */
const registerListeningRoutes = (
  app: OpenAPIHono,
  {
    books,
    viewerOf,
    profileOf,
    isInReach,
    streamFile,
    standings,
    refusalToPlay,
  }: ListeningRouteOptions,
): void => {
  app.openapi(listBookStandingsRoute, async (context) => {
    const profileId = await profileOf(context.req.raw.headers);

    if (profileId === null) {
      return context.json(NOBODY, 401);
    }

    return context.json(
      { standings: standings === undefined ? [] : await standings.list(profileId) },
      200,
    );
  });

  app.openapi(saveBookStandingRoute, async (context) => {
    const profileId = await profileOf(context.req.raw.headers);
    const { bookId } = context.req.valid("param");

    if (profileId === null) {
      return context.json(NOBODY, 401);
    }

    if (standings === undefined || !(await isInReach(context.req.raw.headers, bookId))) {
      return context.json(refuse("error.book.noSuchBook"), 404);
    }

    return context.json(await standings.save(profileId, bookId, context.req.valid("json")), 200);
  });

  app.openapi(forgetBookStandingRoute, async (context) => {
    const profileId = await profileOf(context.req.raw.headers);

    if (profileId === null) {
      return context.json(NOBODY, 401);
    }

    await standings?.forget(profileId, context.req.valid("param").bookId);

    return context.body(null, 204);
  });

  app.openapi(streamChapterAudioRoute, async (context) => {
    const { bookId, chapterId } = context.req.valid("param");

    if ((await viewerOf(context.req.raw.headers)) === null) {
      return context.json(NOBODY, 401);
    }

    const refusal = (await refusalToPlay?.(context.req.raw.headers, chapterId)) ?? null;

    if (refusal !== null) {
      return Response.json(refusal, { status: 403 });
    }

    const file = (await isInReach(context.req.raw.headers, bookId, chapterId))
      ? await books.readChapterFile(chapterId)
      : null;

    if (file === null || !isAudiobookFormat(file.format)) {
      return context.json(refuse("error.common.noSuchTrack"), 404);
    }

    const streamed = await streamFile(file.path, context.req.header("range") ?? null);

    if (streamed === null) {
      return context.json(refuse("error.common.thatTrackCouldNotBeRead"), 404);
    }

    const headers: Record<string, string> = {
      "content-type": SOUNDS[file.format] ?? streamed.contentType,
      "accept-ranges": "bytes",
      "cache-control": "private, max-age=3600",
    };

    if (streamed.contentRange !== null) {
      headers["content-range"] = streamed.contentRange;
    }

    if (streamed.contentLength !== null) {
      headers["content-length"] = streamed.contentLength;
    }

    return context.body(streamed.body, streamed.status === 206 ? 206 : 200, headers);
  });

  app.openapi(saveListeningRoute, async (context) => {
    const profileId = await profileOf(context.req.raw.headers);
    const { bookId } = context.req.valid("param");
    const where = context.req.valid("json");

    if (profileId === null) {
      return context.json(NOBODY, 401);
    }

    const isSaved =
      (await isInReach(context.req.raw.headers, bookId, where.chapterId)) &&
      (await books.saveListening(profileId, bookId, where));

    return isSaved
      ? context.body(null, 204)
      : context.json(refuse("error.listening.noSuchTrackInThatBook"), 404);
  });

  app.openapi(readListeningRoute, async (context) => {
    const profileId = await profileOf(context.req.raw.headers);
    const { bookId } = context.req.valid("param");

    if (profileId === null) {
      return context.json(NOBODY, 401);
    }

    return context.json(
      {
        progress: (await isInReach(context.req.raw.headers, bookId))
          ? await books.readListening(profileId, bookId)
          : null,
      },
      200,
    );
  });

  app.openapi(listListeningRoute, async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);
    const profileId = await profileOf(context.req.raw.headers);

    if (viewer === null || profileId === null) {
      return context.json(NOBODY, 401);
    }

    return context.json(
      {
        listenings: await books.listListening(viewer, profileId, context.req.valid("query").limit),
      },
      200,
    );
  });

  app.openapi(forgetListeningRoute, async (context) => {
    const profileId = await profileOf(context.req.raw.headers);

    if (profileId === null) {
      return context.json(NOBODY, 401);
    }

    await books.forgetListening(profileId, context.req.valid("param").bookId);

    return context.body(null, 204);
  });
};

export { registerListeningRoutes };
