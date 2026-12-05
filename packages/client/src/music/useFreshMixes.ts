import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { getRealtimeClient } from '@ValenceClient/realtime/getRealtimeClient';
import { PlaybackEventSchema } from '@ValenceContracts/schemas/MusicRemote';
import { musicQueries } from '@ValenceClient/query/musicQueries';

/**
 * Reads today's mixes again the moment the server says the ones reaching beyond the library have
 * arrived, so a "Made for" row or the stations appear without the page being refreshed.
 */
const useFreshMixes = (): void => {
  const queryClient = useQueryClient();

  useEffect(
    () =>
      getRealtimeClient().subscribe('playback', (event) => {
        const parsed = PlaybackEventSchema.safeParse(event.payload);

        if (parsed.success && parsed.data.kind === 'mixesReady') {
          void queryClient.invalidateQueries({ queryKey: musicQueries.mixes().queryKey });
        }
      }),
    [queryClient],
  );
};

export { useFreshMixes };
