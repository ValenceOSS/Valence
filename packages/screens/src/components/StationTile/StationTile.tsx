import { useState } from 'react';
import { Heart as HeartIcon, ImagePlus as ImagePlusIcon } from '@keyline-icons/react';
import { Heart as HeartFilledIcon, Play as PlayFilledIcon } from '@keyline-icons/react/fill';
import { ContextMenu } from '@ValenceUI/ContextMenu';
import { Icon } from '@ValenceUI/Icon';
import { MediaCard } from '@ValenceUI/MediaCard';
import { useFavouriteStation } from '@ValenceScreens/radio/useFavouriteStation';
import { usePlayStation } from '@ValenceClient/radio/usePlayStation';
import type { StationTileProps } from './StationTile.types';
import { StationIconDialog } from './components/StationIconDialog/StationIconDialog';
import { say } from '@ValenceI18n/say';

const TAGS_SHOWN = 2;

/**
 * A radio station as a card: its logo whole on a square, its name, and where it is from and what it
 * plays, marked with a heart where it is a favourite. Pressing it plays the station live; its menu
 * plays it too, keeps it among the favourites or takes it out, and changes the icon it is drawn with.
 *
 * @param station - The station.
 */
const StationTile = ({ station }: StationTileProps) => {
  const play = usePlayStation();
  const favourite = useFavouriteStation();
  const [isChangingIcon, setIsChangingIcon] = useState(false);
  const about = [station.country, ...station.tags.slice(0, TAGS_SHOWN)]
    .filter((part) => part !== null && part !== '')
    .join(' · ');

  return (
    <>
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
                  ? say('screens.bookDialog.stopKeeping')
                  : say('screens.bookDialog.keep'),
                icon: <Icon of={station.isFavourite ? HeartFilledIcon : HeartIcon} size={16} />,
                onChoose: () => {
                  favourite(station, !station.isFavourite);
                },
              },
              {
                id: 'icon',
                label: say('screens.radio.changeIcon'),
                icon: <Icon of={ImagePlusIcon} size={16} />,
                onChoose: () => {
                  setIsChangingIcon(true);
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

      <StationIconDialog
        station={station}
        isOpen={isChangingIcon}
        onClose={() => {
          setIsChangingIcon(false);
        }}
      />
    </>
  );
};

StationTile.displayName = 'StationTile';

export { StationTile };
