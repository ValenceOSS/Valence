import { Radio } from '@keyline-icons/react-native';
import { useQuery } from '@tanstack/react-query';
import { usePlayStation } from '@ValenceClient/radio/usePlayStation';
import { radioQueries } from '@ValenceClient/query/radioQueries';
import { AMusicTile } from '@ValenceMobile/components/AMusicTile/AMusicTile';
import { AShelf } from '@ValenceMobile/components/AShelf/AShelf';
import { ASpinner } from '@ValenceMobile/components/ASpinner/ASpinner';
import { Button } from '@ValenceMobile/components/Button/Button';
import { Words } from '@ValenceMobile/components/Words/Words';
import { useTheColours } from '@ValenceMobile/theme/useTheColours';
import type { RadioStation } from '@ValenceContracts/schemas/RadioStation';
import type { PartOfAudio } from '@ValenceMobile/music/PartOfAudio';
import { say } from '@ValenceI18n/say';

/**
 * The radio part of the audio tab: the stations this profile keeps and played lately and those
 * rising, as shelves, above the stations most listened to as tiles for the page to lay out and draw
 * only as they come near — all from the open directory of internet radio. Pressing one plays it live.
 *
 * @param isWanted - Whether it is the part showing, so the others read nothing until they are.
 * @returns What it draws above its tiles, and the tiles.
 */
const useRadioPart = (isWanted: boolean): PartOfAudio => {
  const colours = useTheColours();
  const playStation = usePlayStation();
  const mine = useQuery({ ...radioQueries.mine(), enabled: isWanted });
  const popular = useQuery({ ...radioQueries.search({ order: 'clickcount' }), enabled: isWanted });
  const rising = useQuery({ ...radioQueries.search({ order: 'trend' }), enabled: isWanted });

  const aStation = (station: RadioStation, side?: number) => (
    <AMusicTile
      {...(side === undefined ? {} : { side })}
      title={station.name}
      detail={station.tags[0] ?? null}
      artwork={station.logoUrl}
      standIn={Radio}
      onPress={() => {
        playStation(station);
      }}
    />
  );

  const shelfOf = (title: string, stations: readonly RadioStation[]) =>
    stations.length === 0 ? null : (
      <AShelf
        title={title}
        items={stations}
        keyOf={(station) => station.key}
        drawn={(station) => aStation(station)}
      />
    );

  return {
    above: (
      <>
        {mine.isPending && popular.isPending ? <ASpinner colour={colours.textMuted} /> : null}
        {shelfOf(say('phone.audio.yourStations'), mine.data?.favourites ?? [])}
        {shelfOf(say('phone.audio.playedLately'), mine.data?.recent ?? [])}
        {shelfOf(say('phone.audio.rising'), rising.data ?? [])}
        <Words size="heading">{say('phone.audio.mostListenedTo')}</Words>
        {popular.isError ? (
          <>
            <Words tone="muted">{say('phone.audio.theStationsCouldNotBeRead')}</Words>
            <Button
              tone="quiet"
              isBusy={popular.isFetching}
              onPress={() => {
                void popular.refetch();
              }}
            >
              {say('common.tryAgain')}
            </Button>
          </>
        ) : null}
      </>
    ),
    tiles: (popular.data ?? []).map((station) => ({
      key: station.key,
      draw: (side) => aStation(station, side),
    })),
  };
};

export { useRadioPart };
