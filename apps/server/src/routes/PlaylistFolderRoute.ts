import { createRoute, z } from '@hono/zod-openapi';
import { RefusalSchema } from '@ValenceContracts/schemas/Refusal';
import {
  ChangePlaylistFolderSchema,
  CreatePlaylistFolderSchema,
  FilePlaylistSchema,
  PlaylistFolderSchema,
  PlaylistFoldersSchema,
} from '@ValenceContracts/schemas/PlaylistFolder';

const PlaylistFolderError = RefusalSchema.openapi('PlaylistFolderError');

/**
 * Describes a refusal one of these routes answers with.
 *
 * @param description - What the refusal means.
 * @returns The response's description.
 */
const refused = (description: string) => ({
  description,
  content: { 'application/json': { schema: PlaylistFolderError } },
});

const FolderParams = z.object({ folderId: z.string().uuid() });

const listPlaylistFoldersRoute = createRoute({
  method: 'get',
  path: '/api/playlist-folders',
  tags: ['Music'],
  summary: 'The folders this profile keeps its playlists in, and which folder each is filed in',
  description:
    'Folders are this profile’s own arrangement of the playlists it can see, its own and those shared with it or followed, and can sit inside one another. A playlist that is filed nowhere sits at the top.',
  responses: {
    200: {
      description: 'The folders, and where each filed playlist is',
      content: {
        'application/json': { schema: PlaylistFoldersSchema.openapi('PlaylistFolders') },
      },
    },
    401: refused('Nobody is signed in, or no profile is chosen'),
  },
});

const createPlaylistFolderRoute = createRoute({
  method: 'post',
  path: '/api/playlist-folders',
  tags: ['Music'],
  summary: 'Make a folder for playlists, at the top or inside another',
  request: {
    body: {
      content: {
        'application/json': { schema: CreatePlaylistFolderSchema.openapi('CreatePlaylistFolder') },
      },
    },
  },
  responses: {
    201: {
      description: 'The folder made',
      content: { 'application/json': { schema: PlaylistFolderSchema.openapi('PlaylistFolder') } },
    },
    401: refused('Nobody is signed in, or no profile is chosen'),
    404: refused('There is no such folder to make it in'),
    409: refused('Folders go no more than eight deep'),
  },
});

const changePlaylistFolderRoute = createRoute({
  method: 'patch',
  path: '/api/playlist-folders/{folderId}',
  tags: ['Music'],
  summary: 'Rename a folder, or move it into another or out to the top',
  request: {
    params: FolderParams,
    body: {
      content: {
        'application/json': { schema: ChangePlaylistFolderSchema.openapi('ChangePlaylistFolder') },
      },
    },
  },
  responses: {
    200: {
      description: 'The folder as it now is',
      content: { 'application/json': { schema: PlaylistFolderSchema } },
    },
    401: refused('Nobody is signed in, or no profile is chosen'),
    404: refused('There is no such folder, or none to move it into'),
    409: refused(
      'A folder cannot go inside itself or a folder within it, nor more than eight deep',
    ),
  },
});

const removePlaylistFolderRoute = createRoute({
  method: 'delete',
  path: '/api/playlist-folders/{folderId}',
  tags: ['Music'],
  summary: 'Remove a folder, keeping everything in it',
  description:
    'The folders and playlists it held move up to wherever it sat. No playlist is removed.',
  request: { params: FolderParams },
  responses: {
    204: { description: 'It is gone' },
    401: refused('Nobody is signed in, or no profile is chosen'),
    404: refused('There is no such folder'),
  },
});

const filePlaylistRoute = createRoute({
  method: 'put',
  path: '/api/playlists/{playlistId}/folder',
  tags: ['Music'],
  summary: 'File a playlist in one of this profile’s folders, or take it out to the top',
  request: {
    params: z.object({ playlistId: z.string().uuid() }),
    body: {
      content: { 'application/json': { schema: FilePlaylistSchema.openapi('FilePlaylist') } },
    },
  },
  responses: {
    204: { description: 'It is filed' },
    401: refused('Nobody is signed in, or no profile is chosen'),
    404: refused('There is no such playlist this profile can see, or no such folder'),
  },
});

export {
  changePlaylistFolderRoute,
  createPlaylistFolderRoute,
  filePlaylistRoute,
  listPlaylistFoldersRoute,
  removePlaylistFolderRoute,
};
