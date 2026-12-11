import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { musicQueries } from '@ValenceClient/query/musicQueries';
import { requestsQueries } from '@ValenceClient/query/requestsQueries';

/**
 * A way to read again what a song request changes: the requests, and the playlists, mixes and top
 * songs whose missing songs say whether each has been asked for.
 *
 * @returns What reads them again.
 */
const useRereadAfterSongRequest = (): (() => void) => {
  const cache = useQueryClient();

  return useCallback(() => {
    void cache.invalidateQueries({ queryKey: requestsQueries.key });
    void cache.invalidateQueries({ queryKey: musicQueries.playlistsKey });
    void cache.invalidateQueries({ queryKey: musicQueries.mixesKey });
    void cache.invalidateQueries({ queryKey: musicQueries.topSongsKey });
  }, [cache]);
};

export { useRereadAfterSongRequest };
