import { StyleSheet, Text, View } from "react-native";
import { Star } from "@keyline-icons/react-native/fill";
import { ChannelLogo } from "@ValenceTv/components/ChannelLogo/ChannelLogo";
import { Icon } from "@ValenceTv/components/Icon/Icon";
import { Shade } from "@ValenceTv/components/Shade/Shade";
import { channelTagsOf } from "@ValenceClient/live/channelTagsOf";
import { groupRecordingsByDay } from "@ValenceClient/live/groupRecordingsByDay";
import { liveClockTime } from "@ValenceClient/live/liveClockTime";
import { lineOnAndroid } from "@ValenceTv/theme/lineOnAndroid";
import { tokens } from "@ValenceTv/theme/tokens";
import type { NowAndNextProps } from "@ValenceTv/screens/LivePlayer/components/NowAndNext/NowAndNext.types";
import { t } from "@ValenceI18n/t";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";

const LOGO = { width: 144, height: 88 };

/**
 * What is on the channel being watched and what follows it, over the bottom of the picture: the
 * channel's logo, number and name, the programme on now with its times and how far through it is,
 * and the next programme with when it starts. Where the channel will not play, why is said in place
 * of the programme.
 *
 * @param channel - The channel.
 * @param onNow - The programme on it now, if the guide knows.
 * @param upNext - The programme after, if the guide knows.
 * @param now - The time now, in milliseconds.
 * @param problem - Why the channel will not play, if it will not.
 * @param recording - The earlier programme being caught up on and how far into it, in seconds, in
 *   place of what is on now, or nothing while the channel plays live.
 */
const NowAndNext = ({
  channel,
  onNow,
  upNext,
  now,
  problem,
  recording = null,
}: NowAndNextProps) => {
  const { name } = channelTagsOf(channel.name);
  const shown = recording?.item ?? onNow;
  const starts = shown === null ? null : Date.parse(shown.startsAt);
  const ends = shown === null ? null : Date.parse(shown.endsAt);
  const at = recording === null ? now : (starts ?? 0) + recording.played * 1000;
  const through =
    starts === null || ends === null || ends <= starts
      ? null
      : Math.min(Math.max((at - starts) / (ends - starts), 0), 1);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Shade
        colors={["rgba(0,0,0,0)", "rgba(0,0,0,0)", "rgba(0,0,0,0.92)"]}
        locations={[0, 0.45, 1]}
        flat="rgba(0,0,0,0.5)"
        style={StyleSheet.absoluteFill}
      />

      <Text style={styles.hint}>
        {recording !== null
          ? t("tv.livePlayer.moveThroughItOrGoBackToLive")
          : channel.archiveDays === null
            ? t("tv.livePlayer.changeChannelHint")
            : t("tv.livePlayer.changeChannelOrListEarlier")}
      </Text>

      <View style={styles.panel}>
        <ChannelLogo
          channelId={channel.id}
          name={name}
          hasLogo={channel.hasLogo}
          width={LOGO.width}
          height={LOGO.height}
        />

        <View style={styles.words}>
          <View style={styles.channelLine}>
            {channel.number === null ? null : <Text style={styles.number}>{channel.number}</Text>}
            <Text numberOfLines={1} style={styles.channel}>
              {name}
            </Text>
            {channel.isFavourite ? (
              <Icon of={Star} size={28} colour={tokens.colours.accent} />
            ) : null}
          </View>

          {problem === null ? (
            <>
              <Text numberOfLines={1} style={styles.title}>
                {shown?.title ?? t("screens.liveTvPage.liveNowNoGuide")}
              </Text>

              {shown === null || through === null ? null : (
                <View style={styles.timeLine}>
                  <Text style={styles.time}>{liveClockTime(shown.startsAt)}</Text>
                  <View style={styles.track}>
                    <View style={[styles.through, { flex: through }]} />
                    <View style={{ flex: 1 - through }} />
                  </View>
                  <Text style={styles.time}>{liveClockTime(shown.endsAt)}</Text>
                </View>
              )}

              {recording === null ? null : (
                <Text numberOfLines={1} style={styles.next}>
                  {t("screens.liveTvPage.dayStartToEnd", {
                    day: groupRecordingsByDay([recording.item], now)[0]?.day ?? "",
                    start: liveClockTime(recording.item.startsAt),
                    end: liveClockTime(recording.item.endsAt),
                  })}
                </Text>
              )}

              {upNext === null || recording !== null ? null : (
                <Text numberOfLines={1} style={styles.next}>
                  {t("screens.liveTvPage.nextTimeTitle", {
                    time: liveClockTime(upNext.startsAt),
                    title: upNext.title,
                  })}
                </Text>
              )}
            </>
          ) : (
            <Text style={styles.problem}>{problem}</Text>
          )}
        </View>
      </View>
    </View>
  );
};

NowAndNext.displayName = "NowAndNext";

const styles = StyleSheet.create({
  hint: {
    fontFamily: FONT_FAMILIES.sans,
    position: "absolute",
    top: tokens.space.xl,
    right: tokens.space.edge,
    color: tokens.colours.muted,
    fontSize: tokens.type.small,
    ...lineOnAndroid(tokens.type.small),
  },
  panel: {
    position: "absolute",
    left: tokens.space.edge,
    right: tokens.space.edge,
    bottom: tokens.space.xl,
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.space.lg,
  },
  words: { flex: 1, gap: tokens.space.xs },
  channelLine: { flexDirection: "row", alignItems: "center", gap: tokens.space.sm },
  number: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.muted,
    fontSize: tokens.type.body,
    ...lineOnAndroid(tokens.type.body),
    fontWeight: "700",
  },
  channel: {
    fontFamily: FONT_FAMILIES.sans,
    flexShrink: 1,
    color: tokens.colours.muted,
    fontSize: tokens.type.body,
    ...lineOnAndroid(tokens.type.body),
    fontWeight: "600",
  },
  title: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.title,
    ...lineOnAndroid(tokens.type.title),
    fontWeight: "700",
  },
  timeLine: { flexDirection: "row", alignItems: "center", gap: tokens.space.sm },
  time: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.muted,
    fontSize: tokens.type.small,
    ...lineOnAndroid(tokens.type.small),
    fontVariant: ["tabular-nums"],
  },
  track: {
    flex: 1,
    flexDirection: "row",
    height: 6,
    overflow: "hidden",
    borderRadius: 3,
    backgroundColor: "rgba(255,255,255,0.25)",
  },
  through: { backgroundColor: tokens.colours.text },
  next: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.muted,
    fontSize: tokens.type.body,
    ...lineOnAndroid(tokens.type.body),
  },
  problem: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.heading,
    ...lineOnAndroid(tokens.type.heading),
    fontWeight: "600",
  },
});

export { NowAndNext };
