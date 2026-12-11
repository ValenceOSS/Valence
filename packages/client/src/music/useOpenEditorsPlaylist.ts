import { useQueryClient } from '@tanstack/react-query';
import type { EditorsPlaylist } from '@ValenceContracts/schemas/MusicEditors';
import { importPlaylist } from '@ValenceClient/music/importPlaylist';
import { musicQueries } from '@ValenceClient/query/musicQueries';

/**
 * Opens a playlist the catalogues' editors made, to look at: it is read into a copy kept in step
 * with the catalogue, which stays out of this profile's playlists until it is followed — or the
 * copy already made, looked at or followed, is found again.
 *
 * @returns Opens a playlist, giving the id of this profile's copy, or nothing where it could not.
 */
const useOpenEditorsPlaylist = () => {
  const queries = useQueryClient();

  return async (playlist: EditorsPlaylist): Promise<string | null> => {
    const answer = await importPlaylist({
      name: playlist.title.slice(0, 100),
      source: { kind: playlist.source, url: playlist.url },
      keepsSynced: true,
      isPreview: true,
    });

    if (answer.kind === 'refused') {
      return null;
    }

    await queries.invalidateQueries({ queryKey: musicQueries.playlistsKey });

    return answer.value.playlistId;
  };
};

export { useOpenEditorsPlaylist };
