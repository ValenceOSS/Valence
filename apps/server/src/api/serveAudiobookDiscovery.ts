import {
  audiobookPreferencesRoute,
  audiobookRequestKeyRoute,
  discoverAudiobooksRoute,
  followAudiobooksRoute,
  hideAudiobooksRoute,
  unfollowAudiobooksRoute,
  unhideAudiobooksRoute,
} from '@ValenceServer/routes/AudiobookDiscoveryRoute';
import { refuse } from '@ValenceI18n/refuse';
import type { OpenAPIHono } from '@hono/zod-openapi';
import type { AppContext } from '@ValenceServer/api/AppContext';

/**
 * Serves the audiobooks to listen to next, the Open Library work each one not in the library is
 * asked for by, and the series and authors each profile follows and what it does not want suggested.
 *
 * @param app - The app to add the routes to.
 * @param context - What the routes need.
 */
const serveAudiobookDiscovery = (
  app: OpenAPIHono,
  context: Pick<AppContext, 'audiobookDiscovery' | 'viewerOf' | 'readProfileId'>,
): void => {
  const { audiobookDiscovery, viewerOf, readProfileId } = context;

  if (audiobookDiscovery === undefined) {
    return;
  }

  const nobody = refuse('error.common.nobodyIsSignedIn');

  app.openapi(discoverAudiobooksRoute, async (context) => {
    const [viewer, profileId] = await Promise.all([
      viewerOf(context.req.raw.headers),
      readProfileId(context.req.raw.headers),
    ]);

    return viewer === null || profileId === null
      ? context.json(nobody, 401)
      : context.json(await audiobookDiscovery.discover(viewer, profileId), 200);
  });

  app.openapi(audiobookRequestKeyRoute, async (context) => {
    if ((await viewerOf(context.req.raw.headers)) === null) {
      return context.json(nobody, 401);
    }

    const { title, author } = context.req.valid('query');

    return context.json(
      { openLibraryId: await audiobookDiscovery.requestKey(title, author ?? null) },
      200,
    );
  });

  app.openapi(audiobookPreferencesRoute, async (context) => {
    const profileId = await readProfileId(context.req.raw.headers);

    return profileId === null
      ? context.json(nobody, 401)
      : context.json(await audiobookDiscovery.preferences(profileId), 200);
  });

  app.openapi(followAudiobooksRoute, async (context) => {
    const profileId = await readProfileId(context.req.raw.headers);

    if (profileId === null) {
      return context.json(nobody, 401);
    }

    await audiobookDiscovery.follow(profileId, context.req.valid('json'));

    return context.body(null, 204);
  });

  app.openapi(unfollowAudiobooksRoute, async (context) => {
    const profileId = await readProfileId(context.req.raw.headers);

    if (profileId === null) {
      return context.json(nobody, 401);
    }

    const { kind, key } = context.req.valid('param');

    await audiobookDiscovery.unfollow(profileId, kind, key);

    return context.body(null, 204);
  });

  app.openapi(hideAudiobooksRoute, async (context) => {
    const profileId = await readProfileId(context.req.raw.headers);

    if (profileId === null) {
      return context.json(nobody, 401);
    }

    await audiobookDiscovery.hide(profileId, context.req.valid('json'));

    return context.body(null, 204);
  });

  app.openapi(unhideAudiobooksRoute, async (context) => {
    const profileId = await readProfileId(context.req.raw.headers);

    if (profileId === null) {
      return context.json(nobody, 401);
    }

    const { kind, key } = context.req.valid('param');

    await audiobookDiscovery.unhide(profileId, kind, key);

    return context.body(null, 204);
  });
};

export { serveAudiobookDiscovery };
