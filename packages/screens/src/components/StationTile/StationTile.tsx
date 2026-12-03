import { Heart as HeartIcon } from '@keyline-icons/react';
import { Heart as HeartFilledIcon, Play as PlayFilledIcon } from '@keyline-icons/react/fill';
import { ContextMenu } from '@ValenceUI/ContextMenu';
import { Icon } from '@ValenceUI/Icon';
import { MediaCard } from '@ValenceUI/MediaCard';
import { useFavouriteStation } from '@ValenceScreens/radio/useFavouriteStation';
import { usePlayStation } from '@ValenceScreens/radio/usePlayStation';
import type { StationTileProps } from './StationTile.types';
import { say } from '@ValenceI18n/say';

const TAGS_SHOWN = 2;

/**
 * A radio station as a card: its logo whole on a square, its name, and where it is from and what it
 * plays, marked with a heart where it is a favourite. Pressing it plays the station live; its menu
 * plays it too and keeps it among the favourites, or takes it out.
 *
 * @param station - The station.
 */
const StationTile = ({ station }: StationTileProps) => {
  const play = usePlayStation();
  const favourite = useFavouriteStation();
  const about = [station.country, ...station.tags.slice(0, TAGS_SHOWN)]
    .filter((part) => part !== null && part !== '')
    .join(' · ');

  return (
    <ContextMenu
      label={station.name}
      groups={[
        {
          items: [
            {
              id: 'play',
              label: say('common.play'),
              icon: <Icon of={PlayFilledIcon} size={16} />,
              onChoose: () => {
                play(station);
              },
            },
            {
              id: 'favourite',
              label: station.isFavourite
                ? say('screens.radio.removeFromFavourites')
                : say('screens.radio.addToFavourites'),
              icon: <Icon of={station.isFavourite ? HeartFilledIcon : HeartIcon} size={16} />,
              onChoose: () => {
                favourite(station, !station.isFavourite);
              },
            },
          ],
        },
      ]}
    >
      <MediaCard
        title={station.name}
        subtitle={about}
        shape="square"
        fitsWhole
        {...(station.logoUrl === null ? {} : { imageUrl: station.logoUrl })}
        {...(station.isFavourite
          ? { corner: { icon: HeartFilledIcon, label: say('screens.radio.aFavourite') } }
          : {})}
        onSelect={() => {
          play(station);
        }}
        className="w-full"
      />
    </ContextMenu>
  );
};

StationTile.displayName = 'StationTile';

export { StationTile };
