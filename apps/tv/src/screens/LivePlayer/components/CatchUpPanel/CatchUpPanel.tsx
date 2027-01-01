import { useQuery } from "@tanstack/react-query";
import { ActivityIndicator, StyleSheet, Text } from "react-native";
import { History, Play } from "@keyline-icons/react-native/fill";
import { ActionRow } from "@ValenceTv/components/ActionRow/ActionRow";
import { SidePanel } from "@ValenceTv/components/SidePanel/SidePanel";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";
import { lineOnAndroid } from "@ValenceTv/theme/lineOnAndroid";
import { tokens } from "@ValenceTv/theme/tokens";
import { groupRecordingsByDay } from "@ValenceClient/live/groupRecordingsByDay";
import { liveClockTime } from "@ValenceClient/live/liveClockTime";
import { liveQueries } from "@ValenceClient/query/liveQueries";
import { t } from "@ValenceI18n/t";
import type { CatchUpPanelProps } from "@ValenceTv/screens/LivePlayer/components/CatchUpPanel/CatchUpPanel.types";

/**
 * The channel's earlier programmes that can still be caught up on, down the right of the picture:
 * newest first, each named with its day and times and what it is about where the guide says, and a way back to the channel live at the top
 * while one is playing. The remote starts on the way back to live, or on the newest programme.
 *
 * @param channelId - The channel.
 * @param now - The time now, to name the days by.
 * @param playing - The programme playing, or nothing while the channel plays live.
 * @param onPlay - Told to play a programme from its start.
 * @param onBackToLive - Told to go back to the channel live.
 * @param title - What it is called, where more than catching up, such as the channel's name.
 * @param isOverAPage - Whether it is over a page, such as the guide, rather than over the picture.
 */
const CatchUpPanel = ({
  channelId,
  now,
  playing,
  onPlay,
  onBackToLive,
  title = t("screens.liveTvPage.catchUp"),
  isOverAPage = false,
}: CatchUpPanelProps) => {
  const recordings = useQuery(liveQueries.recordings(channelId));
  const held = recordings.data ?? [];

  return (
    <SidePanel title={title} isOverAPage={isOverAPage}>
      {playing === null ? null : (
        <ActionRow
          label={t("screens.liveTvPage.backToLive")}
          icon={Play}
          onPress={onBackToLive}
          hasPreferredFocus
        />
      )}

      {recordings.isPending ? (
        <ActivityIndicator size="large" color={tokens.colours.text} />
      ) : recordings.isError ? (
        <Text style={styles.said}>{t("common.thatCouldNotBeRead")}</Text>
      ) : held.length === 0 ? (
        <Text style={styles.said}>{t("screens.liveTvPage.nothingToCatchUpOnYet")}</Text>
      ) : (
        groupRecordingsByDay(held, now).flatMap((group, inGroup) =>
          group.recordings.map((recording, at) => (
            <ActionRow
              key={recording.startsAt}
              label={recording.title}
              detail={t("screens.liveTvPage.dayStartToEnd", {
                day: group.day,
                start: liveClockTime(recording.startsAt),
                end: liveClockTime(recording.endsAt),
              })}
              {...(recording.description === null ? {} : { note: recording.description })}
              icon={playing?.startsAt === recording.startsAt ? Play : History}
              hasPreferredFocus={playing === null && inGroup === 0 && at === 0}
              onPress={() => {
                onPlay(recording);
              }}
            />
          )),
        )
      )}
    </SidePanel>
  );
};

CatchUpPanel.displayName = "CatchUpPanel";

const styles = StyleSheet.create({
  said: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.muted,
    fontSize: tokens.type.body,
    ...lineOnAndroid(tokens.type.body),
    paddingHorizontal: tokens.space.md,
    paddingVertical: tokens.space.lg,
  },
});

export { CatchUpPanel };
