import { useQuery } from '@tanstack/react-query';
import { radioQueries } from '@ValenceClient/query/radioQueries';
import { StationShelf } from '@ValenceScreens/components/StationShelf/StationShelf';
import { say } from '@ValenceI18n/say';

/**
 * A row of radio stations for a front page: the ones somebody favourited or played lately, or the
 * ones listened to most everywhere where they have none yet.
 */
const RadioRow = () => {
  const mine = useQuery(radioQueries.mine());
  const kept = [
    ...new Map(
      [...(mine.data?.favourites ?? []), ...(mine.data?.recent ?? [])].map(
        (station) => [station.key, station] as const,
      ),
    ).values(),
  ];
  const popular = useQuery({
    ...radioQueries.search({ order: 'clickcount' }),
    enabled: mine.isSuccess && kept.length === 0,
  });

  return (
    <StationShelf
      heading={
        kept.length > 0 ? say('screens.radio.yourStations') : say('screens.radio.popularStations')
      }
      stations={kept.length > 0 ? kept : (popular.data ?? [])}
    />
  );
};

RadioRow.displayName = 'RadioRow';

export { RadioRow };
