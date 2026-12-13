import {
  changeHomePreferencesRoute,
  readHomePreferencesRoute,
} from '@ValenceServer/routes/HomePreferencesRoute';
import type { AppContext } from '@ValenceServer/api/AppContext';
import type { OpenAPIHono } from '@hono/zod-openapi';
import { refuse } from '@ValenceI18n/refuse';

/**
 * Registers the endpoints for what a profile keeps off its home page.
 *
 * @param app - The application to register them on.
 * @param context - What they are answered with.
 */
const serveHomePreferences = (app: OpenAPIHono, context: AppContext): void => {
  const { homePreferences, readProfileId } = context;

  app.openapi(readHomePreferencesRoute, async (context) => {
    const profileId = await readProfileId(context.req.raw.headers);

    if (profileId === null) {
      return context.json(refuse('error.common.nobodyIsSignedIn'), 401);
    }

    return context.json(await homePreferences.read(profileId), 200);
  });

  app.openapi(changeHomePreferencesRoute, async (context) => {
    const profileId = await readProfileId(context.req.raw.headers);

    if (profileId === null) {
      return context.json(refuse('error.common.nobodyIsSignedIn'), 401);
    }

    return context.json(await homePreferences.change(profileId, context.req.valid('json')), 200);
  });
};

export { serveHomePreferences };
