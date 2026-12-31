import {
  clearRecentSearchesRoute,
  forgetSearchRoute,
  listRecentSearchesRoute,
  rememberSearchRoute,
} from "@ValenceServer/routes/RecentSearchRoute";
import type { AppContext } from "@ValenceServer/api/AppContext";
import type { OpenAPIHono } from "@hono/zod-openapi";
import { refuse } from "@ValenceI18n/refuse";

/**
 * Registers the recent search endpoints.
 *
 * @param app - The application to register them on.
 * @param context - What they are answered with.
 */
const serveRecentSearches = (app: OpenAPIHono, context: AppContext): void => {
  const { recentSearches, readProfileId, realtime } = context;

  /**
   * Tells every screen this profile has open that its recent searches have changed.
   *
   * @param profileId - Whose searches changed.
   */
  const tellTheirScreens = (profileId: string): void => {
    realtime?.publish(
      "profile",
      { event: "recentSearches" },
      { kind: "profiles", profileIds: [profileId] },
    );
  };

  app.openapi(listRecentSearchesRoute, async (context) => {
    const profileId = await readProfileId(context.req.raw.headers);

    if (profileId === null) {
      return context.json(refuse("error.common.nobodyIsSignedIn"), 401);
    }

    return context.json({ searches: await recentSearches.list(profileId) }, 200);
  });

  app.openapi(rememberSearchRoute, async (context) => {
    const profileId = await readProfileId(context.req.raw.headers);

    if (profileId === null) {
      return context.json(refuse("error.common.nobodyIsSignedIn"), 401);
    }

    const { words, searchedAt } = context.req.valid("json");
    const now = Date.now();
    const at = searchedAt === undefined ? now : Math.min(Date.parse(searchedAt), now);

    await recentSearches.remember(profileId, words, new Date(at));
    tellTheirScreens(profileId);

    return context.body(null, 204);
  });

  app.openapi(forgetSearchRoute, async (context) => {
    const profileId = await readProfileId(context.req.raw.headers);

    if (profileId === null) {
      return context.json(refuse("error.common.nobodyIsSignedIn"), 401);
    }

    await recentSearches.forget(profileId, context.req.valid("query").words);
    tellTheirScreens(profileId);

    return context.body(null, 204);
  });

  app.openapi(clearRecentSearchesRoute, async (context) => {
    const profileId = await readProfileId(context.req.raw.headers);

    if (profileId === null) {
      return context.json(refuse("error.common.nobodyIsSignedIn"), 401);
    }

    await recentSearches.clear(profileId);
    tellTheirScreens(profileId);

    return context.body(null, 204);
  });
};

export { serveRecentSearches };
