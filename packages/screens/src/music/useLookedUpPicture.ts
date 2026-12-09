import { useContext } from 'react';
import { QueryClient, QueryClientContext, useQuery } from '@tanstack/react-query';
import { readLookedUpPicture } from '@ValenceClient/music/readLookedUpPicture';

const LOOKED_UP = /^\/api\/music\/catalogue\//u;

const ASK_AGAIN_MS = 2500;

const MOST_ASKS = 40;

const ON_ITS_OWN = new QueryClient();

/**
 * The address to draw a picture from once it can be drawn. A picture the server finds on another
 * site is asked after first, and asked after again every few seconds while the server is still
 * looking, so no page waits on an open request; any other picture is drawn at once. The answers are
 * kept in the application's cache, or in one of the hook's own where a picture is drawn outside it.
 *
 * @param src - The picture's address, or nothing.
 * @returns The address once the picture is ready, or nothing until then or where there is none, and
 *   whether the server is still looking for it.
 */
const useLookedUpPicture = (src: string | null): { src: string | null; isLooking: boolean } => {
  const cache = useContext(QueryClientContext) ?? ON_ITS_OWN;
  const isLookedUp = src !== null && LOOKED_UP.test(src);
  const asked = useQuery(
    {
      queryKey: ['lookedUpPicture', src] as const,
      queryFn: () => readLookedUpPicture(src ?? ''),
      enabled: isLookedUp,
      staleTime: Infinity,
      gcTime: 30 * 60_000,
      refetchInterval: (query) =>
        query.state.data === 'looking' && query.state.dataUpdateCount < MOST_ASKS
          ? ASK_AGAIN_MS
          : false,
    },
    cache,
  );

  if (!isLookedUp) {
    return { src, isLooking: false };
  }

  return {
    src: asked.data === 'ready' ? src : null,
    isLooking:
      asked.data === undefined ||
      (asked.data === 'looking' &&
        (cache.getQueryState(['lookedUpPicture', src])?.dataUpdateCount ?? 0) < MOST_ASKS),
  };
};

export { useLookedUpPicture };
