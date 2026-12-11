import { useContext, useEffect, useRef } from 'react';
import { QueryClient, QueryClientContext, useQuery } from '@tanstack/react-query';
import { readLookedUpPicture } from '@ValenceClient/music/readLookedUpPicture';
import type { LookedUpAsking, LookedUpPicture } from '@ValenceClient/music/readLookedUpPicture';

const LOOKED_UP = /^(?:https?:\/\/[^/]+)?\/api\/music\/catalogue\//u;

const ASK_AGAIN_MS = 2500;

const MOST_ASKS = 40;

const MISSING_ASKED_AGAIN_AFTER_MS = 5 * 60_000;

const ON_ITS_OWN = new QueryClient();

type LookedUpOptions = LookedUpAsking & {
  onGivenUp?: () => void;
  isHeld?: (src: string) => Promise<boolean>;
};

/**
 * The address to draw a picture from once it can be drawn. A picture the server finds on another
 * site is asked after first, and asked after again every few seconds while the server is still
 * looking, so no page waits on an open request; any other picture is drawn at once. After forty
 * asks with the server still looking it is given up on, as one the server has none of is, and
 * either is asked after again some minutes later rather than never. An app that keeps pictures it
 * has drawn can say whether it holds one already, which is then drawn without asking at all. The
 * answers are kept in the application's cache, or in one of the hook's own where a picture is
 * drawn outside it.
 *
 * @param src - The picture's address, or nothing.
 * @param options - Headers to sign the asking with, whether the picture should come with the
 *   answer, for an app that loads pictures its own way, who to tell once it is given up on, and how
 *   to tell whether the app holds the picture already.
 * @returns The address once the picture is ready, or nothing until then or where there is none, and
 *   whether the server is still looking for it.
 */
const useLookedUpPicture = (
  src: string | null,
  { onGivenUp, isHeld, ...asking }: LookedUpOptions = {},
): { src: string | null; isLooking: boolean } => {
  const cache = useContext(QueryClientContext) ?? ON_ITS_OWN;
  const isLookedUp = src !== null && LOOKED_UP.test(src);
  const key = ['lookedUpPicture', isLookedUp ? src : null] as const;
  const held = useQuery(
    {
      queryKey: ['heldPicture', isLookedUp ? src : null],
      queryFn: async () => (isHeld === undefined ? false : isHeld(src ?? '').catch(() => false)),
      enabled: isLookedUp && isHeld !== undefined,
      staleTime: Infinity,
      gcTime: 30 * 60_000,
    },
    cache,
  );
  const isHeldHere = held.data === true;
  const isCheckingHeld = isLookedUp && isHeld !== undefined && held.data === undefined;
  const asked = useQuery(
    {
      queryKey: key,
      queryFn: async (): Promise<LookedUpPicture> => {
        const askedBefore = cache.getQueryState(key)?.dataUpdateCount ?? 0;
        const said = await readLookedUpPicture(src ?? '', asking);

        return said === 'looking' && askedBefore + 1 >= MOST_ASKS ? 'missing' : said;
      },
      enabled: isLookedUp && !isCheckingHeld && !isHeldHere,
      staleTime: (query) =>
        query.state.data === 'missing' ? MISSING_ASKED_AGAIN_AFTER_MS : Infinity,
      gcTime: 30 * 60_000,
      refetchInterval: (query) => (query.state.data === 'looking' ? ASK_AGAIN_MS : false),
    },
    cache,
  );
  const isGivenUp = isLookedUp && asked.data === 'missing';
  const toldGivenUp = useRef(onGivenUp);

  useEffect(() => {
    toldGivenUp.current = onGivenUp;
  });

  useEffect(() => {
    if (isGivenUp) {
      toldGivenUp.current?.();
    }
  }, [isGivenUp, src]);

  if (!isLookedUp || isHeldHere) {
    return { src, isLooking: false };
  }

  return {
    src: asked.data === 'ready' ? src : null,
    isLooking: asked.data === undefined || asked.data === 'looking',
  };
};

export { useLookedUpPicture };
