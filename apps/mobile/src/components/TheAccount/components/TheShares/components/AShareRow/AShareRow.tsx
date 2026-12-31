import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { ABadge } from "@ValenceMobile/components/ABadge/ABadge";
import { ATonedPicture } from "@ValenceMobile/components/ATonedPicture/ATonedPicture";
import { GREY_TONE } from "@ValenceMobile/pictures/GREY_TONE";
import { Button } from "@ValenceMobile/components/Button/Button";
import { Words } from "@ValenceMobile/components/Words/Words";
import { onThisServer } from "@ValenceMobile/platform/onThisServer";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import { withAlpha } from "@ValenceCore/functions/withAlpha";
import { saidWhen } from "@ValenceClient/format/saidWhen";
import { nameTheNextEpisode } from "@ValenceClient/playback/nameTheNextEpisode";
import { posterOfShare } from "@ValenceClient/sharing/posterOfShare";
import { saidOpened } from "@ValenceClient/sharing/saidOpened";
import { shareStanding } from "@ValenceClient/sharing/shareStanding";
import { untilWhen } from "@ValenceClient/sharing/untilWhen";
import { t } from "@ValenceI18n/t";
import type { AShareRowProps } from "@ValenceMobile/components/TheAccount/components/TheShares/components/AShareRow/AShareRow.types";

const POSTER_WIDE = 48;

const styles = StyleSheet.create({
  poster: { borderRadius: 8, height: POSTER_WIDE * 1.5, overflow: "hidden", width: POSTER_WIDE },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  standing: { alignItems: "center", flexDirection: "row", gap: 8, marginTop: 4 },
  until: { flexShrink: 1 },
  words: { flex: 1, gap: 2 },
});

/**
 * One link somebody has handed out, as the web's share panel draws it: the poster of what it opens,
 * its name with the episode under it or that it is the whole series, when it was made and how often
 * it has been opened, how it stands on a badge with what will end it, and a button to revoke it while
 * it can be.
 *
 * @param share - The link.
 * @param now - What to treat as now, so its standing can be tested.
 * @param onWithdraw - Told the link should be revoked.
 */
const AShareRow = ({ share, now, onWithdraw }: AShareRowProps) => {
  const colours = useTheColours();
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
    <View style={styles.row}>
      <View
        style={[
          styles.poster,
          { backgroundColor: withAlpha(colours.text, 0.08), opacity: standing.isLive ? 1 : 0.5 },
        ]}
      >
        {poster === null || isMissing ? null : (
          <ATonedPicture
            uri={onThisServer(poster)}
            tone={standing.isLive ? null : GREY_TONE}
            style={styles.poster}
            onMissing={() => {
              setIsMissing(true);
            }}
          />
        )}
      </View>

      <View style={styles.words}>
        <Words isStrong lines={1}>
          {share.title}
        </Words>
        {under === null ? null : (
          <Words tone="muted" lines={1}>
            {under}
          </Words>
        )}
        <Words size="small" tone="muted">
          {[made === null ? null : t("common.madeCreatedAt", { createdAt: made }), opened]
            .filter((part) => part !== null)
            .join(" · ")}
        </Words>
        <View style={styles.standing}>
          <ABadge tone={standing.isLive ? "success" : standing.canWithdraw ? "busy" : "quiet"}>
            {standing.label}
          </ABadge>
          {standing.canWithdraw ? (
            <View style={styles.until}>
              <Words size="small" tone="muted" lines={1}>
                {untilWhen(share)}
              </Words>
            </View>
          ) : null}
        </View>
      </View>

      {standing.canWithdraw ? (
        <Button
          tone="quiet"
          label={t("common.withdrawTheLinkToTitle", { title: share.title })}
          onPress={() => {
            onWithdraw(share);
          }}
        >
          {t("common.withdraw")}
        </Button>
      ) : null}
    </View>
  );
};

AShareRow.displayName = "AShareRow";

export { AShareRow };
