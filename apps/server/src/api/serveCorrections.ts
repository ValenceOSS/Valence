import { findSayingWhy } from '@ValenceServer/sources/findSayingWhy';
import {
  correctAlbumRoute,
  correctBookRoute,
  forgetAlbumCorrectionRoute,
  forgetArtistMatchRoute,
  forgetBookCorrectionRoute,
  listArtistAliasesRoute,
  matchArtistRoute,
  mergeArtistsRoute,
  searchAlbumMatchesRoute,
  searchArtistMatchesRoute,
  searchBookMatchesRoute,
  separateArtistAliasRoute,
} from '@ValenceServer/routes/CorrectionRoute';
import type { AppContext } from '@ValenceServer/api/AppContext';
import type { OpenAPIHono } from '@hono/zod-openapi';
import { refuse } from '@ValenceI18n/refuse';

const NOT_FOR_YOU = refuse('common.thatIsForAdministrators');

/**
 * Registers the endpoints an administrator tells a book or an album what it really is with, for one
 * its files or a lookup took for something else — the same correction a film or a series has.
 *
 * @param app - The application to register them on.
 * @param context - What they are answered with.
 */
const serveCorrections = (app: OpenAPIHono, context: AppContext): void => {
  const { books, music, library, requires } = context;

  const mayCorrect = (headers: Headers): Promise<boolean> => requires(headers, 'media.override');

  app.openapi(searchBookMatchesRoute, async (context) => {
    if (books === undefined || !(await mayCorrect(context.req.raw.headers))) {
      return context.json(NOT_FOR_YOU, 404);
    }

    const { found, refusal } = await findSayingWhy(() =>
      books.searchMatches(context.req.valid('query').q),
    );

    return refusal === null ? context.json({ matches: found }, 200) : context.json(refusal, 503);
  });

  app.openapi(correctBookRoute, async (context) => {
    if (books === undefined || !(await mayCorrect(context.req.raw.headers))) {
      return context.json(NOT_FOR_YOU, 404);
    }

    const corrected = await books.correct(
      context.req.valid('param').bookId,
      context.req.valid('json').openLibraryId,
    );

    return corrected
      ? context.json({ corrected }, 200)
      : context.json(refuse('error.corrections.thatBookOrThatWorkOn'), 404);
  });

  app.openapi(forgetBookCorrectionRoute, async (context) => {
    if (books === undefined || !(await mayCorrect(context.req.raw.headers))) {
      return context.json(NOT_FOR_YOU, 404);
    }

    const { bookId } = context.req.valid('param');
    const held = await books.readMatchSubject(bookId);
    const corrected = await books.forgetCorrection(bookId);

    if (corrected && held !== null) {
      await library.scan(held.book.libraryId, false);
    }

    return corrected
      ? context.json({ corrected: false }, 200)
      : context.json(refuse('error.common.noSuchBook'), 404);
  });

  app.openapi(searchAlbumMatchesRoute, async (context) => {
    if (music === undefined || !(await mayCorrect(context.req.raw.headers))) {
      return context.json(NOT_FOR_YOU, 404);
    }

    const { found, refusal } = await findSayingWhy(() =>
      music.corrections.search(context.req.valid('query').q),
    );

    return refusal === null ? context.json({ matches: found }, 200) : context.json(refusal, 503);
  });

  app.openapi(correctAlbumRoute, async (context) => {
    if (music === undefined || !(await mayCorrect(context.req.raw.headers))) {
      return context.json(NOT_FOR_YOU, 404);
    }

    const corrected = await music.corrections.correct(
      context.req.valid('param').albumId,
      context.req.valid('json'),
    );

    return corrected
      ? context.json({ corrected }, 200)
      : context.json(refuse('error.common.noSuchAlbum'), 404);
  });

  app.openapi(forgetAlbumCorrectionRoute, async (context) => {
    if (music === undefined || !(await mayCorrect(context.req.raw.headers))) {
      return context.json(NOT_FOR_YOU, 404);
    }

    const corrected = await music.corrections.forget(context.req.valid('param').albumId);

    return corrected
      ? context.json({ corrected: false }, 200)
      : context.json(refuse('error.common.noSuchAlbum'), 404);
  });

  app.openapi(listArtistAliasesRoute, async (context) => {
    if (music === undefined || !(await mayCorrect(context.req.raw.headers))) {
      return context.json(NOT_FOR_YOU, 404);
    }

    const names = await music.merges.aliasesOf(context.req.valid('param').artistId);

    return names === null
      ? context.json(refuse('error.music.noSuchArtist'), 404)
      : context.json({ names }, 200);
  });

  app.openapi(mergeArtistsRoute, async (context) => {
    if (music === undefined || !(await mayCorrect(context.req.raw.headers))) {
      return context.json(NOT_FOR_YOU, 404);
    }

    const merged = await music.merges.merge(
      context.req.valid('param').artistId,
      context.req.valid('json').artistIds,
    );

    return merged
      ? context.json({ merged }, 200)
      : context.json(refuse('error.music.noSuchArtist'), 404);
  });

  app.openapi(separateArtistAliasRoute, async (context) => {
    if (music === undefined || !(await mayCorrect(context.req.raw.headers))) {
      return context.json(NOT_FOR_YOU, 404);
    }

    const separated = await music.merges.separate(
      context.req.valid('param').artistId,
      context.req.valid('query').name,
    );

    return separated === null
      ? context.json(refuse('error.music.noSuchArtist'), 404)
      : context.json(separated, 200);
  });

  app.openapi(searchArtistMatchesRoute, async (context) => {
    if (music === undefined || !(await mayCorrect(context.req.raw.headers))) {
      return context.json(NOT_FOR_YOU, 404);
    }

    const { found, refusal } = await findSayingWhy(() =>
      music.merges.search(context.req.valid('query').q),
    );

    return refusal === null ? context.json({ matches: found }, 200) : context.json(refusal, 503);
  });

  app.openapi(matchArtistRoute, async (context) => {
    if (music === undefined || !(await mayCorrect(context.req.raw.headers))) {
      return context.json(NOT_FOR_YOU, 404);
    }

    const matched = await music.merges.match(
      context.req.valid('param').artistId,
      context.req.valid('json').musicBrainzId,
    );

    return matched === null
      ? context.json(refuse('error.music.noSuchArtist'), 404)
      : context.json(matched, 200);
  });

  app.openapi(forgetArtistMatchRoute, async (context) => {
    if (music === undefined || !(await mayCorrect(context.req.raw.headers))) {
      return context.json(NOT_FOR_YOU, 404);
    }

    const matched = await music.merges.match(context.req.valid('param').artistId, null);

    return matched === null
      ? context.json(refuse('error.music.noSuchArtist'), 404)
      : context.json(matched, 200);
  });
};

export { serveCorrections };
