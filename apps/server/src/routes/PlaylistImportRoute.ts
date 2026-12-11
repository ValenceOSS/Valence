import { createRoute, z } from '@hono/zod-openapi';
import { RefusalSchema } from '@ValenceContracts/schemas/Refusal';
import {
  ImportPlaylistSchema,
  ListenBrainzPlaylistsSchema,
  PlaylistImportResultSchema,
} from '@ValenceContracts/schemas/PlaylistImport';

const PlaylistImportError = RefusalSchema.openapi('PlaylistImportError');

/**
 * Describes a refusal one of these routes answers with.
 *
 * @param description - What the refusal means.
 * @returns The response's description.
 */
const refused = (description: string) => ({
  description,
  content: { 'application/json': { schema: PlaylistImportError } },
});

const importPlaylistRoute = createRoute({
  method: 'post',
  path: '/api/music/playlists/import',
  tags: ['Music'],
  summary: 'Import a playlist from a file, ListenBrainz or Last.fm',
  request: {
    body: {
      content: { 'application/json': { schema: ImportPlaylistSchema.openapi('ImportPlaylist') } },
    },
  },
  responses: {
    201: {
      description: 'The playlist made, and how many of its songs the library has',
      content: {
        'application/json': { schema: PlaylistImportResultSchema.openapi('PlaylistImportResult') },
      },
    },
    401: refused('Nobody is signed in, or no profile is chosen'),
    422: refused('The playlist could not be read'),
  },
});

const followPlaylistRoute = createRoute({
  method: 'put',
  path: '/api/music/playlists/{playlistId}/follow',
  tags: ['Music'],
  summary: 'Follow a catalogue playlist opened to look at, adding it to this profile’s playlists',
  request: { params: z.object({ playlistId: z.string().uuid() }) },
  responses: {
    204: { description: 'It is followed' },
    401: refused('Nobody is signed in, or no profile is chosen'),
    404: refused('There is no such playlist being looked at'),
  },
});

const listenBrainzPlaylistsRoute = createRoute({
  method: 'get',
  path: '/api/music/playlists/import/listenbrainz',
  tags: ['Music'],
  summary: 'A ListenBrainz user’s public playlists, to import one',
  request: { query: z.object({ user: z.string().trim().min(1).max(100) }) },
  responses: {
    200: {
      description: 'The playlists',
      content: {
        'application/json': {
          schema: ListenBrainzPlaylistsSchema.openapi('ListenBrainzPlaylists'),
        },
      },
    },
    401: refused('Nobody is signed in'),
  },
});

export { followPlaylistRoute, importPlaylistRoute, listenBrainzPlaylistsRoute };
