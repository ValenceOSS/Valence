import { askForMedia } from '@ValenceClient/requests/fetchMediaRequests';
import type { MediaRequest } from '@ValenceContracts/schemas/MediaRequest';
import type { PlaylistMissingSong } from '@ValenceContracts/schemas/Playlist';

type SongAsked =
  | { kind: 'asked'; request: MediaRequest }
  | { kind: 'notAlone' }
  | { kind: 'refused'; message: string };

const NOT_ALONE = 'error.server.thatSongCannotBeFoundOnItsOwn';

/**
 * Asks for one song on its own: by the title and artist it was named by, and on the album it is on
 * where that is known, so the server need not look for the album.
 *
 * @param song - The song, as it was named.
 * @param albumMusicBrainzId - Its album's release group, where known.
 * @returns The request made; or that the song cannot be found on its own, so its album should be
 *   offered instead; or why it was refused.
 */
const askForSong = async (
  song: PlaylistMissingSong,
  albumMusicBrainzId?: string,
): Promise<SongAsked> => {
  const sent = await askForMedia({
    kind: 'song',
    named: song,
    ...(albumMusicBrainzId === undefined ? {} : { albumMusicBrainzId }),
  });

  return sent.value !== null
    ? { kind: 'asked', request: sent.value }
    : sent.refusal?.code === NOT_ALONE
      ? { kind: 'notAlone' }
      : { kind: 'refused', message: sent.refusal?.message ?? '' };
};

export type { SongAsked };

export { askForSong };
