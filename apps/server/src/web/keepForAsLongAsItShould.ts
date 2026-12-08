import type { MiddlewareHandler } from 'hono';
import { cacheControlOf } from '@ValenceServer/web/cacheControlOf';

/**
 * Serves files of the web app or the television layout, telling the browser how long it may keep
 * each one it sends, and leaving whatever is not one of those files to whoever answers it.
 *
 * @param serve - What sends the files.
 * @returns The middleware.
 */
const keepForAsLongAsItShould =
  (serve: MiddlewareHandler): MiddlewareHandler =>
  async (context, next) => {
    const answer = await serve(context, next);

    if (answer instanceof Response) {
      const value = cacheControlOf(context.req.path, answer.headers.get('content-type'));

      if (value !== null) {
        answer.headers.set('Cache-Control', value);
      }
    }

    return answer;
  };

export { keepForAsLongAsItShould };
