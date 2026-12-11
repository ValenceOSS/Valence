import { z } from 'zod';
import { sendToServer } from '@ValenceClient/admin/sendToServer';

/**
 * Follows a catalogue playlist opened to look at, adding it to this profile's playlists.
 *
 * @param playlistId - The playlist.
 * @returns Whether it is followed now.
 */
const followPlaylist = async (playlistId: string): Promise<boolean> =>
  (
    await sendToServer(
      `/api/music/playlists/${encodeURIComponent(playlistId)}/follow`,
      { method: 'PUT' },
      z.null(),
    )
  ).kind === 'answered';

export { followPlaylist };
