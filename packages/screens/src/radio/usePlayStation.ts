import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useMusicPlayer } from '@ValenceClient/music/useMusicPlayer';
import { radioQueries } from '@ValenceClient/query/radioQueries';
import { notePlayedStation } from '@ValenceClient/radio/fetchRadio';
import type { RadioStation } from '@ValenceContracts/schemas/RadioStation';

/**
 * Plays a radio station live in place of whatever was playing, and notes it as played so it is
 * among those played lately.
 *
 * @returns What plays a station.
 */
const usePlayStation = () => {
  const { player } = useMusicPlayer();
  const cache = useQueryClient();

  return useCallback(
    (station: RadioStation) => {
      player.playStation({
        key: station.key,
        name: station.name,
        logoUrl: station.logoUrl,
        streamUrl: station.streamUrl,
        codec: station.codec,
        bitrate: station.bitrate,
      });
      void notePlayedStation(station).then(() =>
        cache.invalidateQueries({ queryKey: radioQueries.mine().queryKey }),
      );
    },
    [player, cache],
  );
};

export { usePlayStation };
