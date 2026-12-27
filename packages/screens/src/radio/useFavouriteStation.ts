import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { say as toast } from '@ValenceLabs/core/components/Toast/say';
import { radioQueries } from '@ValenceClient/query/radioQueries';
import { favouriteStation } from '@ValenceClient/radio/fetchRadio';
import type { RadioStation } from '@ValenceContracts/schemas/RadioStation';
import { say } from '@ValenceI18n/say';

/**
 * Favourites a radio station, or stops, then reads the stations again so every row agrees.
 *
 * @returns What favourites a station.
 */
const useFavouriteStation = () => {
  const cache = useQueryClient();

  return useCallback(
    (station: RadioStation, isFavourite: boolean) => {
      void favouriteStation(station, isFavourite).then((isSaved) => {
        if (!isSaved) {
          toast(say('common.thatCouldNotBeSavedTryAgain'));

          return;
        }

        void cache.invalidateQueries({ queryKey: radioQueries.key });
      });
    },
    [cache],
  );
};

export { useFavouriteStation };
