import { useState } from "react";
import { Heart as HeartIcon, ImagePlus as ImagePlusIcon } from "@keyline-icons/react";
import { Heart as HeartFilledIcon, Play as PlayFilledIcon } from "@keyline-icons/react/fill";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { MonogramArt } from "@ValenceLabs/core/components/MonogramArt/MonogramArt";
import { MusicTile } from "@ValenceScreens/components/MusicTile/MusicTile";
import { useFavouriteStation } from "@ValenceScreens/radio/useFavouriteStation";
import { usePlayStation } from "@ValenceClient/radio/usePlayStation";
import type { StationTileProps } from "@ValenceScreens/components/StationTile/StationTile.types";
import { StationIconDialog } from "@ValenceScreens/components/StationTile/components/StationIconDialog/StationIconDialog";
import { t } from "@ValenceI18n/t";

const TAGS_SHOWN = 2;

/**
 * A radio station as a card: its logo whole on a square, or its initials where it has none or
 * the logo will not load, its name, and where it is from and what it
 * plays, marked with a heart where it is a favourite. Pressing it plays the station live; its menu
 * plays it too, keeps it among the favourites or takes it out, and changes the icon it is drawn with.
 *
 * @param station - The station.
 */
const StationTile = ({ station }: StationTileProps) => {
  const play = usePlayStation();
  const favourite = useFavouriteStation();
  const [isChangingIcon, setIsChangingIcon] = useState(false);
  const [brokenLogo, setBrokenLogo] = useState<string | null>(null);
  const about = [station.country, ...station.tags.slice(0, TAGS_SHOWN)]
    .filter((part) => part !== null && part !== "")
    .join(" · ");

  return (
    <>
      <MusicTile
        title={station.name}
        detail={about}
        artwork={
          <span className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-tile bg-raised">
            {station.logoUrl === null || station.logoUrl === brokenLogo ? (
              <MonogramArt title={station.name} />
            ) : (
              <img
                src={station.logoUrl}
                alt=""
                className="size-full object-contain p-[12%]"
                onError={() => {
                  setBrokenLogo(station.logoUrl);
                }}
              />
            )}
            {station.isFavourite ? (
              <span className="absolute end-2 top-2 flex size-7 items-center justify-center rounded-full bg-panel/85 text-text shadow-[var(--shadow-raise)] backdrop-blur-sm">
                <Icon of={HeartFilledIcon} size={14} label={t("screens.radio.aFavourite")} />
              </span>
            ) : null}
          </span>
        }
        onOpen={() => {
          play(station);
        }}
        menu={[
          {
            items: [
              {
                id: "play",
                label: t("common.play"),
                icon: PlayFilledIcon,
                onChoose: () => {
                  play(station);
                },
              },
              {
                id: "favourite",
                label: station.isFavourite
                  ? t("screens.bookDialog.stopKeeping")
                  : t("screens.bookDialog.keep"),
                icon: station.isFavourite ? HeartFilledIcon : HeartIcon,
                onChoose: () => {
                  favourite(station, !station.isFavourite);
                },
              },
              {
                id: "icon",
                label: t("screens.radio.changeIcon"),
                icon: ImagePlusIcon,
                onChoose: () => {
                  setIsChangingIcon(true);
                },
              },
            ],
          },
        ]}
      />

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

StationTile.displayName = "StationTile";

export { StationTile };
