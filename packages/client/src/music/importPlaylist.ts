import {
  ListenBrainzPlaylistsSchema,
  PlaylistImportResultSchema,
} from '@ValenceContracts/schemas/PlaylistImport';
import { sendToServer } from '@ValenceClient/admin/sendToServer';
import type { Answer } from '@ValenceClient/admin/sendToServer';
import type {
  ImportPlaylist,
  ListenBrainzPlaylists,
  PlaylistImportResult,
} from '@ValenceContracts/schemas/PlaylistImport';

/**
 * Imports a playlist from a file, ListenBrainz or Last.fm.
 *
 * @param asked - Where from, what to call it, and whether to keep it in step.
 * @returns The playlist made and how many of its songs the library has, or why it was not.
 */
const importPlaylist = (asked: ImportPlaylist): Promise<Answer<PlaylistImportResult>> =>
  sendToServer(
    '/api/music/playlists/import',
    { method: 'POST', body: asked },
    PlaylistImportResultSchema,
  );

/**
 * Lists a ListenBrainz user's public playlists.
 *
 * @param user - Their ListenBrainz name.
 * @returns The playlists, or why they could not be listed.
 */
const listListenBrainzPlaylists = (user: string): Promise<Answer<ListenBrainzPlaylists>> =>
  sendToServer(
    `/api/music/playlists/import/listenbrainz?${new URLSearchParams({ user }).toString()}`,
    { method: 'GET' },
    ListenBrainzPlaylistsSchema,
  );

export { importPlaylist, listListenBrainzPlaylists };
