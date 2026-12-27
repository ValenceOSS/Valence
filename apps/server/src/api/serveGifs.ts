import { listGifCategoriesRoute, searchGifsRoute } from '@ValenceServer/routes/GifRoute';
import { readKlipy } from '@ValenceServer/gifs/readKlipy';
import { refuse } from '@ValenceI18n/refuse';
import type { AppContext } from '@ValenceServer/api/AppContext';
import type { OpenAPIHono } from '@hono/zod-openapi';

/**
 * Lets a signed-in profile look through KLIPY for a GIF to use as its picture, with the key an
 * administrator gave, so the key never leaves the server. Without a key GIFs are off, and the
 * categories say so rather than refusing.
 *
 * @param app - The application.
 * @param context - The settings and who is asking.
 * @param fetchImpl - How KLIPY is fetched.
 */
const serveGifs = (
  app: OpenAPIHono,
  context: Pick<AppContext, 'settings' | 'readProfileId'>,
  fetchImpl: (url: string) => Promise<Response> = fetch,
): void => {
  const { settings, readProfileId } = context;

  app.openapi(listGifCategoriesRoute, async (asked) => {
    const profileId = await readProfileId(asked.req.raw.headers);

    if (profileId === null) {
      return asked.json(refuse('error.common.nobodyIsSignedIn'), 401);
    }

    const { klipyKey } = await settings.read();

    if (klipyKey === '') {
      return asked.json({ isOn: false, categories: [] }, 200);
    }

    const categories = await readKlipy(klipyKey, profileId, fetchImpl).categories();

    return asked.json({ isOn: true, categories: categories ?? [] }, 200);
  });

  app.openapi(searchGifsRoute, async (asked) => {
    const profileId = await readProfileId(asked.req.raw.headers);

    if (profileId === null) {
      return asked.json(refuse('error.common.nobodyIsSignedIn'), 401);
    }

    const { klipyKey } = await settings.read();
    const { q, page } = asked.req.valid('query');
    const found =
      klipyKey === '' ? null : await readKlipy(klipyKey, profileId, fetchImpl).search(q, page);

    return found === null
      ? asked.json(refuse('error.gifs.unreachable'), 503)
      : asked.json(found, 200);
  });
};

export { serveGifs };
