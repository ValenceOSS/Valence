import {
  changePlaylistFolderRoute,
  createPlaylistFolderRoute,
  filePlaylistRoute,
  listPlaylistFoldersRoute,
  removePlaylistFolderRoute,
} from '@ValenceServer/routes/PlaylistFolderRoute';
import { refuse } from '@ValenceI18n/refuse';
import type { OpenAPIHono } from '@hono/zod-openapi';
import type { PlaylistFolderStore } from '@ValenceServer/playlists/folders/PlaylistFolderStore';
import type { Viewer } from '@ValenceServer/visibility/Viewer';

type PlaylistFolderRouteOptions = {
  viewerOf: (headers: Headers) => Promise<Viewer | null>;
  folders: PlaylistFolderStore;
  canSee: (viewer: Viewer, playlistId: string) => Promise<boolean>;
};

const NOBODY = refuse('error.common.nobodyIsSignedIn');

const NO_SUCH_FOLDER = refuse('error.music.noSuchPlaylistFolder');

const TOO_DEEP = refuse('error.music.foldersGoNoDeeper');

/**
 * The routes for the folders a profile keeps its playlists in: listing them with where each
 * playlist is filed, making, renaming, moving and removing them, and filing a playlist the profile
 * can see. Only a profile has folders, so somebody signed in without one choosing is refused.
 *
 * @param app - The app to add them to.
 * @param options - Who is asking, the folders, and whether the profile can see a playlist.
 */
const registerPlaylistFolderRoutes = (
  app: OpenAPIHono,
  { viewerOf, folders, canSee }: PlaylistFolderRouteOptions,
): void => {
  const profileAsking = async (headers: Headers) => {
    const viewer = await viewerOf(headers);

    return viewer?.kind === 'account' && viewer.profileId !== null
      ? { viewer, profileId: viewer.profileId }
      : null;
  };

  app.openapi(listPlaylistFoldersRoute, async (context) => {
    const asking = await profileAsking(context.req.raw.headers);

    return asking === null
      ? context.json(NOBODY, 401)
      : context.json(await folders.read(asking.profileId), 200);
  });

  app.openapi(createPlaylistFolderRoute, async (context) => {
    const asking = await profileAsking(context.req.raw.headers);

    if (asking === null) {
      return context.json(NOBODY, 401);
    }

    const { name, parentId } = context.req.valid('json');
    const made = await folders.create(asking.profileId, name, parentId);

    if (made.kind === 'tooDeep') {
      return context.json(TOO_DEEP, 409);
    }

    return made.kind === 'missing'
      ? context.json(NO_SUCH_FOLDER, 404)
      : context.json(made.folder, 201);
  });

  app.openapi(changePlaylistFolderRoute, async (context) => {
    const asking = await profileAsking(context.req.raw.headers);

    if (asking === null) {
      return context.json(NOBODY, 401);
    }

    const changed = await folders.change(
      asking.profileId,
      context.req.valid('param').folderId,
      context.req.valid('json'),
    );

    if (changed.kind === 'loop') {
      return context.json(refuse('error.music.aFolderCannotGoInsideItself'), 409);
    }

    if (changed.kind === 'tooDeep') {
      return context.json(TOO_DEEP, 409);
    }

    return changed.kind === 'missing'
      ? context.json(NO_SUCH_FOLDER, 404)
      : context.json(changed.folder, 200);
  });

  app.openapi(removePlaylistFolderRoute, async (context) => {
    const asking = await profileAsking(context.req.raw.headers);

    if (asking === null) {
      return context.json(NOBODY, 401);
    }

    return (await folders.remove(asking.profileId, context.req.valid('param').folderId))
      ? context.body(null, 204)
      : context.json(NO_SUCH_FOLDER, 404);
  });

  app.openapi(filePlaylistRoute, async (context) => {
    const asking = await profileAsking(context.req.raw.headers);

    if (asking === null) {
      return context.json(NOBODY, 401);
    }

    const { playlistId } = context.req.valid('param');

    if (!(await canSee(asking.viewer, playlistId))) {
      return context.json(refuse('error.music.noSuchPlaylist'), 404);
    }

    return (await folders.file(asking.profileId, playlistId, context.req.valid('json').folderId))
      ? context.body(null, 204)
      : context.json(NO_SUCH_FOLDER, 404);
  });
};

export { registerPlaylistFolderRoutes };
