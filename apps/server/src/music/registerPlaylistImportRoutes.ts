import {
  followPlaylistRoute,
  importPlaylistRoute,
  listenBrainzPlaylistsRoute,
} from '@ValenceServer/routes/PlaylistImportRoute';
import { refuse } from '@ValenceI18n/refuse';
import type { OpenAPIHono } from '@hono/zod-openapi';
import type { PlaylistImports } from '@ValenceServer/playlists/import/createPlaylistImports';
import type { Viewer } from '@ValenceServer/visibility/Viewer';

type PlaylistImportRouteOptions = {
  viewerOf: (headers: Headers) => Promise<Viewer | null>;
  imports: PlaylistImports;
};

/**
 * Serves bringing playlists in from elsewhere: from a file, from ListenBrainz, whose playlists can
 * be listed by user, and from Last.fm — and following a catalogue playlist opened to look at.
 *
 * @param app - The app to add the routes to.
 * @param options - Who is asking, and the imports.
 */
const registerPlaylistImportRoutes = (
  app: OpenAPIHono,
  { viewerOf, imports }: PlaylistImportRouteOptions,
): void => {
  app.openapi(importPlaylistRoute, async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);

    if (viewer?.kind !== 'account' || viewer.profileId === null) {
      return context.json(refuse('error.common.nobodyIsSignedIn'), 401);
    }

    const made = await imports.start(viewer, context.req.valid('json'));

    if (made === 'noKey') {
      return context.json(refuse('error.music.importNeedsAKey'), 422);
    }

    if (made === 'unread') {
      return context.json(refuse('error.music.thatPlaylistCouldNotBeRead'), 422);
    }

    return made === null
      ? context.json(refuse('error.common.nobodyIsSignedIn'), 401)
      : context.json(made, 201);
  });

  app.openapi(followPlaylistRoute, async (context) => {
    const viewer = await viewerOf(context.req.raw.headers);

    if (viewer?.kind !== 'account' || viewer.profileId === null) {
      return context.json(refuse('error.common.nobodyIsSignedIn'), 401);
    }

    return (await imports.follow(viewer, context.req.valid('param').playlistId))
      ? context.body(null, 204)
      : context.json(refuse('error.music.noSuchPlaylist'), 404);
  });

  app.openapi(listenBrainzPlaylistsRoute, async (context) => {
    if ((await viewerOf(context.req.raw.headers)) === null) {
      return context.json(refuse('error.common.nobodyIsSignedIn'), 401);
    }

    return context.json(
      { playlists: await imports.listenBrainz(context.req.valid('query').user) },
      200,
    );
  });
};

export { registerPlaylistImportRoutes };
