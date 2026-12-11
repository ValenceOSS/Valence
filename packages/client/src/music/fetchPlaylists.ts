import { withFrameQuery } from '@ValenceContracts/functions/withFrameQuery';
import type { PhotoFrame } from '@ValenceContracts/schemas/ViewerProfile';
import { readFromServer } from '@ValenceClient/query/readFromServer';
import {
  PlaylistDetailReadSchema,
  PlaylistListReadSchema,
  PlaylistSummaryReadSchema,
} from '@ValenceContracts/schemas/Playlist';
import { JsonValueSchema } from '@ValenceContracts/schemas/JsonValue';
import { RefusalSchema } from '@ValenceContracts/schemas/Refusal';
import type {
  CreatePlaylist,
  PlaylistDetail,
  PlaylistSummary,
  UpdatePlaylist,
} from '@ValenceContracts/schemas/Playlist';
import { say } from '@ValenceI18n/say';

/**
 * Sends a change to the playlists and reads back whether it was taken.
 *
 * @param path - Where the change goes.
 * @param method - How it is sent.
 * @param body - What it says, where it says anything.
 * @returns The answer, or nothing where the server could not be reached.
 */
const change = (path: string, method: string, body?: object): Promise<Response | null> =>
  fetch(path, {
    method,
    credentials: 'same-origin',
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  }).catch(() => null);

/**
 * Reads this profile's playlists and the ones others have shared.
 *
 * @returns The playlists, most recently changed first.
 */
const fetchPlaylists = async (): Promise<PlaylistSummary[]> =>
  (await readFromServer('/api/playlists', PlaylistListReadSchema)).playlists;

/**
 * Reads a playlist, less anything this profile may not see.
 *
 * @param playlistId - The playlist.
 * @returns The playlist and its entries in order.
 */
const fetchPlaylist = (playlistId: string): Promise<PlaylistDetail> =>
  readFromServer(`/api/playlists/${playlistId}`, PlaylistDetailReadSchema);

/**
 * Makes a playlist, optionally with things in it already.
 *
 * @param input - Its name, and anything to start it with.
 * @returns The playlist, or nothing where it could not be made.
 */
const createPlaylist = async (input: CreatePlaylist): Promise<PlaylistSummary | null> => {
  const response = await change('/api/playlists', 'POST', input);

  if (response === null || !response.ok) {
    return null;
  }

  const parsed = PlaylistSummaryReadSchema.safeParse(JsonValueSchema.parse(await response.json()));

  return parsed.success ? parsed.data : null;
};

/**
 * Renames, describes, shares or orders one of this profile's playlists.
 *
 * @param playlistId - The playlist.
 * @param patch - What to change.
 * @returns Whether it was changed.
 */
const updatePlaylist = async (playlistId: string, patch: UpdatePlaylist): Promise<boolean> =>
  (await change(`/api/playlists/${playlistId}`, 'PATCH', patch))?.ok === true;

/**
 * Deletes one of this profile's playlists.
 *
 * @param playlistId - The playlist.
 * @returns Whether it was deleted.
 */
const removePlaylist = async (playlistId: string): Promise<boolean> =>
  (await change(`/api/playlists/${playlistId}`, 'DELETE'))?.ok === true;

/**
 * Adds to the end of one of this profile's playlists.
 *
 * @param playlistId - The playlist.
 * @param mediaItemIds - What to add, in order.
 * @returns Whether they were added.
 */
const addToPlaylist = async (
  playlistId: string,
  mediaItemIds: readonly string[],
): Promise<boolean> =>
  (await change(`/api/playlists/${playlistId}/entries`, 'POST', { mediaItemIds }))?.ok === true;

/**
 * Moves an entry to just after another, or to the top.
 *
 * @param playlistId - The playlist.
 * @param entryId - The entry being moved.
 * @param afterEntryId - The entry it goes after, or nothing for the top.
 * @returns Whether it moved.
 */
const moveInPlaylist = async (
  playlistId: string,
  entryId: string,
  afterEntryId: string | null,
): Promise<boolean> =>
  (await change(`/api/playlists/${playlistId}/entries/${entryId}`, 'PATCH', { afterEntryId }))
    ?.ok === true;

/**
 * Takes an entry out of one of this profile's playlists.
 *
 * @param playlistId - The playlist.
 * @param entryId - The entry.
 * @returns Whether it was taken out.
 */
const dropFromPlaylist = async (playlistId: string, entryId: string): Promise<boolean> =>
  (await change(`/api/playlists/${playlistId}/entries/${entryId}`, 'DELETE'))?.ok === true;

/**
 * Links an entry of one of this profile's playlists, a song the library was not found to hold, to a
 * track it does hold. The link is remembered for the same song in later playlists.
 *
 * @param playlistId - The playlist.
 * @param entryId - The entry.
 * @param trackId - The track in the library.
 * @returns Whether it was linked.
 */
const linkPlaylistEntry = async (
  playlistId: string,
  entryId: string,
  trackId: string,
): Promise<boolean> =>
  (await change(`/api/playlists/${playlistId}/entries/${entryId}/link`, 'PUT', { trackId }))?.ok ===
  true;

/**
 * Unlinks an entry of one of this profile's playlists from the track it plays, leaving the song it
 * names missing from the library again.
 *
 * @param playlistId - The playlist.
 * @param entryId - The entry.
 * @returns Whether it was unlinked.
 */
const unlinkPlaylistEntry = async (playlistId: string, entryId: string): Promise<boolean> =>
  (await change(`/api/playlists/${playlistId}/entries/${entryId}/link`, 'DELETE'))?.ok === true;

/**
 * Where a playlist's own cover is read from, versioned by when the playlist last changed so a new
 * cover is fetched rather than an old one read from a cache.
 *
 * @param playlist - The playlist.
 * @returns The address, or nothing where it has no cover of its own.
 */
const playlistArtworkUrl = (playlist: PlaylistSummary): string | null =>
  playlist.hasOwnArtwork
    ? `/api/playlists/${playlist.id}/artwork?v=${encodeURIComponent(playlist.updatedAt)}`
    : null;

/**
 * Gives one of this profile's playlists a cover of its own.
 *
 * @param playlistId - The playlist.
 * @param picture - The picture, and what kind it is.
 * @param frame - Where it sits in its shape, or nothing for its middle.
 * @returns What was wrong with it, or nothing where it was kept.
 */
const savePlaylistArtwork = async (
  playlistId: string,
  picture: Blob,
  frame: PhotoFrame | null = null,
): Promise<string | null> => {
  const response = await fetch(withFrameQuery(`/api/playlists/${playlistId}/artwork`, frame), {
    method: 'PUT',
    credentials: 'same-origin',
    headers: { 'content-type': picture.type },
    body: picture,
  }).catch(() => null);

  if (response === null) {
    return say('common.thatPictureCouldNotBeSent');
  }

  if (response.ok) {
    return null;
  }

  const said = RefusalSchema.safeParse(await response.json().catch(() => null));

  return said.success ? said.data.error : say('common.thatPictureCouldNotBeUsed');
};

/**
 * Takes a playlist's own cover away, so it is drawn from its songs' albums again.
 *
 * @param playlistId - The playlist.
 * @returns Whether it was taken away.
 */
const dropPlaylistArtwork = async (playlistId: string): Promise<boolean> =>
  (await change(`/api/playlists/${playlistId}/artwork`, 'DELETE'))?.ok === true;

export {
  addToPlaylist,
  createPlaylist,
  dropFromPlaylist,
  dropPlaylistArtwork,
  fetchPlaylist,
  fetchPlaylists,
  linkPlaylistEntry,
  moveInPlaylist,
  playlistArtworkUrl,
  removePlaylist,
  savePlaylistArtwork,
  unlinkPlaylistEntry,
  updatePlaylist,
};
