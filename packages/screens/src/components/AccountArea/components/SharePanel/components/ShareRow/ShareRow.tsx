import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";
import { useState } from "react";
import { Unlink as UnlinkIcon } from "@keyline-icons/react/fill";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { FramedPicture } from "@ValenceLabs/core/components/FramedPicture/FramedPicture";
import { cn } from "@ValenceLabs/core/functions/cn";
import { posterOfShare } from "@ValenceClient/sharing/posterOfShare";
import { nameTheNextEpisode } from "@ValenceClient/playback/nameTheNextEpisode";
import { saidOpened } from "@ValenceClient/sharing/saidOpened";
import { saidWhen } from "@ValenceClient/format/saidWhen";
import { shareStanding } from "@ValenceClient/sharing/shareStanding";
import { untilWhen } from "@ValenceClient/sharing/untilWhen";
import { t } from "@ValenceI18n/t";
import type { ShareRowProps } from "@ValenceScreens/components/AccountArea/components/SharePanel/components/ShareRow/ShareRow.types";

const POSTER_ASPECT = 2 / 3;

/**
 * One link somebody has handed out, as a history row is drawn: the poster of what it opens, its
 * name with the episode under it or that it is the whole series, when it was made and how often it
 * has been opened, how it stands on a badge of its own with what will end it, and a button to revoke
 * it while it can be.
 *
 * @param share - The link.
 * @param now - What to treat as now, so its standing can be tested.
 * @param onWithdraw - Told the link should be revoked.
 */
const ShareRow = ({ share, now, onWithdraw }: ShareRowProps) => {
  const [isMissing, setIsMissing] = useState(false);
  const standing = shareStanding(share, now);
  const poster = posterOfShare(share);
  const made = saidWhen(share.createdAt);
  const opened =
    share.views === 0
      ? t("screens.accountArea.sharePanel.notOpenedYet")
      : t("screens.accountArea.sharePanel.openedTimes", { times: saidOpened(share) });
  const episode =
    share.kind === "series"
      ? t("common.wholeSeries")
      : share.episode === null
        ? null
        : nameTheNextEpisode({
            title: share.episode.title ?? "",
            seasonNumber: share.episode.seasonNumber,
            episodeNumber: share.episode.episodeNumber,
          });
  const under = episode === "" ? null : episode;

  return (
    <ListRow
      title={share.title}
      media={
        <span
          className={cn(
            "block w-12 overflow-hidden rounded-md bg-wash",
            standing.isLive ? "" : "opacity-50 grayscale",
          )}
        >
          {poster === null || isMissing ? (
            <span className="block aspect-[2/3]" />
          ) : (
            <FramedPicture
              src={poster}
              frame={null}
              aspect={POSTER_ASPECT}
              onError={() => {
                setIsMissing(true);
              }}
            />
          )}
        </span>
      }
      description={
        <span className="flex flex-col items-start gap-1">
          {under === null ? null : <span>{under}</span>}
          <span>
            {[made === null ? null : t("common.madeCreatedAt", { createdAt: made }), opened]
              .filter((part) => part !== null)
              .join(" · ")}
          </span>
          <span className="flex items-center gap-2">
            <Badge
              size="sm"
              tone={standing.isLive ? "success" : standing.canWithdraw ? "warning" : "ended"}
            >
              {standing.label}
            </Badge>
            {standing.canWithdraw ? <span>{untilWhen(share)}</span> : null}
          </span>
        </span>
      }
    >
      {standing.canWithdraw ? (
        <Button
          variant="secondary"
          size="sm"
          icon={UnlinkIcon}
          aria-label={t("common.withdrawTheLinkToTitle", { title: share.title })}
          onClick={() => {
            onWithdraw(share);
          }}
        >
          {t("common.withdraw")}
        </Button>
      ) : null}
    </ListRow>
  );
};

ShareRow.displayName = "ShareRow";

export { ShareRow };
