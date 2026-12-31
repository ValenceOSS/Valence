import { Check as CheckIcon } from "@keyline-icons/react";
import { Avatar } from "@ValenceLabs/core/components/Avatar/Avatar";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { MediaTile } from "@ValenceLabs/core/components/MediaTile/MediaTile";
import { describeStanding } from "@ValenceClient/requests/describeStanding";
import { askingOf } from "@ValenceScreens/requests/askingOf";
import { useIsTitleWatched } from "@ValenceScreens/requests/useIsTitleWatched";
import { STATUS_BADGE_TONES } from "@ValenceScreens/requests/STATUS_BADGE_TONES";
import { useStandingOrigin } from "@ValenceScreens/linking/useStandingOrigin";
import { IN_LIBRARY_BADGE } from "@ValenceScreens/library/IN_LIBRARY_BADGE";
import { t } from "@ValenceI18n/t";
import type { CatalogueTileProps } from "@ValenceScreens/components/RequestsPage/components/CatalogueTile/CatalogueTile.types";

/**
 * A film or series from the catalogue as a poster to ask for: where it stands, ticked where it is
 * in the library and watched, with the face of the server it comes from where that is another, and
 * opening it to ask for when pressed.
 *
 * @param title - The title.
 * @param subtitle - The line beneath it, its year unless said.
 * @param onAsk - Called with the title to open, as its address names it.
 */
const CatalogueTile = ({ title, subtitle, onAsk }: CatalogueTileProps) => {
  const originOf = useStandingOrigin();
  const isWatched = useIsTitleWatched();
  const { origin } = originOf(title.standing);
  const isInLibrary = title.standing.status === "library";
  const standing =
    isInLibrary || title.standing.status === "linked" ? null : describeStanding(title.standing);
  const badges = isInLibrary
    ? [{ label: IN_LIBRARY_BADGE.label, tone: IN_LIBRARY_BADGE.tone }]
    : standing === null
      ? []
      : [{ label: standing.label, tone: STATUS_BADGE_TONES[standing.tone] }];

  return (
    <MediaTile
      title={title.title}
      subtitle={subtitle ?? title.year?.toString() ?? ""}
      picture={title.posterUrl}
      badges={badges}
      corner={
        isInLibrary && isWatched(title) ? (
          <Badge size="xs" tone="success" icon={CheckIcon} label={t("common.watched")} />
        ) : undefined
      }
      foot={
        origin === undefined ? undefined : (
          <Avatar
            name={origin.label}
            initials={origin.initial}
            colour={origin.colour}
            src={origin.pictureUrl ?? null}
            size="xs"
          />
        )
      }
      onPress={() => {
        onAsk(askingOf(title));
      }}
    />
  );
};
CatalogueTile.displayName = "CatalogueTile";

export { CatalogueTile };
