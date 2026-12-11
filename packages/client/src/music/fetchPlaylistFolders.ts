import { JsonValueSchema } from '@ValenceContracts/schemas/JsonValue';
import {
  PlaylistFolderSchema,
  PlaylistFoldersSchema,
} from '@ValenceContracts/schemas/PlaylistFolder';
import type {
  ChangePlaylistFolder,
  PlaylistFolder,
  PlaylistFolders,
} from '@ValenceContracts/schemas/PlaylistFolder';

const NOT_FOUND = 404;

/**
 * Sends a change to the folders and reads back the answer.
 *
 * @param path - Where the change goes.
 * @param method - How it is sent.
 * @param body - What it says, where it says anything.
 * @returns The answer, or nothing where the server could not be reached.
 */
const send = (path: string, method: string, body?: object): Promise<Response | null> =>
  fetch(path, {
    method,
    credentials: 'same-origin',
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  }).catch(() => null);

/**
 * Reads the folder that came back from a change, where one did.
 *
 * @param response - The answer.
 * @returns The folder, or nothing where the change was refused.
 */
const folderFrom = async (response: Response | null): Promise<PlaylistFolder | null> => {
  if (response === null || !response.ok) {
    return null;
  }

  const parsed = PlaylistFolderSchema.safeParse(JsonValueSchema.parse(await response.json()));

  return parsed.success ? parsed.data : null;
};

/**
 * Reads the folders this profile keeps its playlists in, and which folder each is filed in. A
 * server too old to keep folders has none; one that could not be reached, or failed, throws, so the
 * read is tried again rather than kept as there being no folders.
 *
 * @returns The folders and where each filed playlist is.
 */
const fetchPlaylistFolders = async (): Promise<PlaylistFolders> => {
  const response = await send('/api/playlist-folders', 'GET');

  if (response === null || (!response.ok && response.status !== NOT_FOUND)) {
    throw new Error('The playlist folders could not be read');
  }

  if (!response.ok) {
    return { folders: [], filed: [] };
  }

  const parsed = PlaylistFoldersSchema.safeParse(JsonValueSchema.parse(await response.json()));

  return parsed.success ? parsed.data : { folders: [], filed: [] };
};

/**
 * Makes a folder, at the top or inside another.
 *
 * @param name - What it is called.
 * @param parentId - The folder to make it in, or nothing for the top.
 * @returns The folder, or nothing where it could not be made.
 */
const createPlaylistFolder = async (
  name: string,
  parentId: string | null,
): Promise<PlaylistFolder | null> =>
  folderFrom(await send('/api/playlist-folders', 'POST', { name, parentId }));

/**
 * Renames a folder, or moves it into another or out to the top.
 *
 * @param folderId - The folder.
 * @param change - Its new name, or where it now sits.
 * @returns The folder as it now is, or nothing where the change was refused.
 */
const changePlaylistFolder = async (
  folderId: string,
  change: ChangePlaylistFolder,
): Promise<PlaylistFolder | null> =>
  folderFrom(await send(`/api/playlist-folders/${folderId}`, 'PATCH', change));

/**
 * Removes a folder, moving everything in it up to where it sat.
 *
 * @param folderId - The folder.
 * @returns Whether it was removed.
 */
const removePlaylistFolder = async (folderId: string): Promise<boolean> =>
  (await send(`/api/playlist-folders/${folderId}`, 'DELETE'))?.ok === true;

/**
 * Files a playlist in a folder, or takes it out to the top.
 *
 * @param playlistId - The playlist.
 * @param folderId - The folder, or nothing for the top.
 * @returns Whether it was filed.
 */
const filePlaylist = async (playlistId: string, folderId: string | null): Promise<boolean> =>
  (await send(`/api/playlists/${playlistId}/folder`, 'PUT', { folderId }))?.ok === true;

export {
  changePlaylistFolder,
  createPlaylistFolder,
  fetchPlaylistFolders,
  filePlaylist,
  removePlaylistFolder,
};
