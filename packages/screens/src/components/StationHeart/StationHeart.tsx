import { useQuery } from "@tanstack/react-query";
import { Heart as HeartIcon } from "@keyline-icons/react";
import { Heart as HeartFilledIcon } from "@keyline-icons/react/fill";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { radioQueries } from "@ValenceClient/query/radioQueries";
import { useFavouriteStation } from "@ValenceScreens/radio/useFavouriteStation";
import type { StationHeartProps } from "@ValenceScreens/components/StationHeart/StationHeart.types";
import { t } from "@ValenceI18n/t";

/**
 * The heart beside a live radio station in the player, where a song would have its own: it keeps
 * the station among the favourites, or takes it out.
 *
 * @param station - The station playing.
 * @param className - Where it sits.
 */
const StationHeart = ({ station, className }: StationHeartProps) => {
  const mine = useQuery(radioQueries.mine());
  const favourite = useFavouriteStation();
  const kept = [...(mine.data?.favourites ?? []), ...(mine.data?.recent ?? [])].find(
    (one) => one.key === station.key,
  );
  const isFavourite = kept?.isFavourite === true;

  return (
    <Button
      variant="ghost"
      size="sm"
      shape="pill"
      icon={isFavourite ? HeartFilledIcon : HeartIcon}
      label={isFavourite ? t("screens.bookDialog.stopKeeping") : t("screens.bookDialog.keep")}
      className={className}
      onClick={() => {
        favourite(
          kept ?? {
            key: station.key,
            name: station.name,
            streamUrl: station.streamUrl,
            logoUrl: station.logoUrl,
            defaultLogoUrl: null,
            iconScope: null,
            country: null,
            tags: [],
            codec: station.codec,
            bitrate: station.bitrate,
            isFavourite: false,
            isOwn: false,
            playedAt: null,
          },
          !isFavourite,
        );
      }}
    />
  );
};

StationHeart.displayName = "StationHeart";

export { StationHeart };
