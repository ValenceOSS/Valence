import { NOBODY_ON_SCREEN } from '@ValenceContracts/schemas/OnScreen';
import { readOnScreenRoute } from '@ValenceServer/routes/OnScreenRoute';
import { refuse } from '@ValenceI18n/refuse';
import type { AppContext } from '@ValenceServer/api/AppContext';
import type { OpenAPIHono } from '@hono/zod-openapi';

/**
 * Registers the endpoint that says who is on screen and what is playing.
 *
 * @param app - The application to register it on.
 * @param context - What it is answered with.
 */
const serveOnScreen = (app: OpenAPIHono, context: AppContext): void => {
  const { library, onScreen, viewerOf } = context;

  app.openapi(readOnScreenRoute, async (context) => {
    const { mediaId } = context.req.valid('param');
    const viewer = await viewerOf(context.req.raw.headers);

    if (viewer === null) {
      return context.json(refuse('error.common.nobodyIsSignedIn'), 401);
    }

    if ((await library.getMedia(mediaId)) === null) {
      return context.json(refuse('error.common.noSuchMediaItem'), 404);
    }

    return context.json((await onScreen?.read(viewer, mediaId)) ?? NOBODY_ON_SCREEN, 200);
  });
};

export { serveOnScreen };
